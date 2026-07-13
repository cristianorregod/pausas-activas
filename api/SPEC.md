# API REST — Pausas Activas

## Visión general

API RESTful que sirve como capa central de datos para el admin panel web y las aplicaciones
desktop instaladas en los equipos de la empresa. Todas las respuestas son JSON.

**Stack recomendado:** Node.js 20 + Express 4 + PostgreSQL 16 + JWT

---

## Convenciones globales

| Elemento | Valor |
|---|---|
| Base URL producción | `https://api.pausas.empresa.com/v1` |
| Base URL desarrollo | `http://localhost:3000/v1` |
| Content-Type | `application/json` |
| Autenticación | `Authorization: Bearer <token>` |
| Formato de fechas | ISO 8601 — `2024-11-20T14:30:00Z` |
| IDs | UUID v4 |

### Estructura de respuesta exitosa

```json
{
  "data": { ... },
  "meta": { "timestamp": "2024-11-20T14:30:00Z" }
}
```

### Estructura de respuesta de error

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "El campo times es requerido",
    "details": [
      { "field": "times", "message": "Requerido" }
    ]
  }
}
```

### Códigos de error

| HTTP | code | Cuándo ocurre |
|---|---|---|
| 400 | `BAD_REQUEST` | Payload malformado |
| 401 | `UNAUTHORIZED` | Token ausente o expirado |
| 403 | `FORBIDDEN` | Rol insuficiente (requiere admin) |
| 404 | `NOT_FOUND` | Recurso no existe |
| 409 | `CONFLICT` | Violación de unicidad |
| 422 | `VALIDATION_ERROR` | Datos inválidos (validación de campos) |
| 500 | `INTERNAL_ERROR` | Error inesperado del servidor |

---

## Autenticación

La autenticación está pensada para comunicación entre aplicaciones, especialmente la
desktop app. El usuario final no debe autenticarse manualmente en cada uso cotidiano:
solo realiza un registro inicial con su correo corporativo y, a partir de ahí, el
dispositivo opera con tokens de sesión.

### Decisiones de implementación

- No se usa Redis.
- El backend emite **access tokens** de corta duración y **refresh tokens** persistidos en PostgreSQL.
- El logout revoca la sesión asociada al refresh token actual.
- El refresh token debe guardarse hasheado en base de datos.
- La identidad principal del usuario es el `email`, que no puede cambiar una vez creado.

### `POST /auth/register-device`

Registra el dispositivo en el primer uso y crea una sesión para la desktop app sin
requerir credenciales manuales recurrentes del usuario.

**Request**
```json
{
  "email": "jgarcia@empresa.com",
  "machineName": "LAPTOP-JGARCIA",
  "appVersion": "1.0.0",
  "ipAddress": "192.168.1.42"
}
```

**Reglas de negocio**
- Si el usuario no existe, se crea con `role: "user"` y `isActive: true`.
- Si el dispositivo ya existe para ese usuario (`user_id + machine_name`), se actualizan
  `app_version`, `ip_address` y `last_seen`.
- Si el usuario cambia de equipo, puede registrar un nuevo dispositivo sin perder los anteriores.
- El correo del usuario es inmutable después del alta inicial.

**Response `201`** (o `200` si el dispositivo ya existía)
```json
{
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "accessTokenExpiresAt": "2024-11-20T14:45:00Z",
    "refreshToken": "rt_abc123...",
    "refreshTokenExpiresAt": "2024-12-20T14:30:00Z",
    "user": {
      "id": "a1b2c3d4-...",
      "email": "jgarcia@empresa.com",
      "role": "user"
    },
    "device": {
      "id": "d1b2c3d4-...",
      "machineName": "LAPTOP-JGARCIA",
      "appVersion": "1.0.0",
      "lastSeen": "2024-11-20T14:30:00Z"
    }
  }
}
```

**Errores**
- `403` — cuenta desactivada
- `422` — email inválido o `machineName` faltante

---

### `POST /auth/logout`

Revoca la sesión actual invalidando el refresh token asociado.

**Headers:** `Authorization: Bearer <token>` _(requerido)_

**Response `204`** — sin cuerpo

---

### `POST /auth/refresh`

Renueva la sesión antes de que expire. La desktop app lo usa en background.

**Request**
```json
{
  "refreshToken": "rt_abc123..."
}
```

**Response `200`**
```json
{
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "accessTokenExpiresAt": "2024-11-20T15:00:00Z",
    "refreshToken": "rt_def456...",
    "refreshTokenExpiresAt": "2024-12-20T15:00:00Z"
  }
}
```

**Reglas de negocio**
- El refresh token rota en cada uso exitoso.
- Si la sesión está revocada o expirada, responde `401`.

---

## Config (cliente desktop)

Este endpoint es el que llama la desktop app al iniciar y en cada ciclo de polling.
No requiere rol admin.

### `GET /config`

Devuelve la configuración activa junto con todos los mensajes activos.
Es el único endpoint que necesita el cliente en modo normal de operación.

**Headers:** `Authorization: Bearer <token>` _(requerido)_

**Response `200`**
```json
{
  "data": {
    "schedule": {
      "id": "s1b2c3d4-...",
      "durationSeconds": 30,
      "label": "Configuración estándar",
      "times": ["10:00", "12:00", "15:00"]
    },
    "messages": [
        {
          "id": "m1b2c3d4-...",
          "content": "¡Es hora de moverse! Haz unos estiramientos de cuello."
        },
        {
          "id": "m2b2c3d4-...",
          "content": "Tómate un descanso. Levántate y camina 5 minutos."
        }
      ]
    }
}
```

**Nota de implementación:**
- Si no hay ningún schedule activo, devuelve `404`. La desktop app debe manejar este caso
  mostrando un mensaje de configuración pendiente en el tray.
- Si no hay mensajes activos, devuelve un único mensaje genérico por defecto:

```json
{
  "id": null,
  "content": "Es momento de tomar una pausa activa."
}
```

---

## Devices (cliente desktop)

### `POST /devices/register`

Registra el equipo la primera vez que se instala la app. Si la combinación
`user_id + machine_name` ya existe, actualiza los campos en lugar de duplicar.

**Headers:** `Authorization: Bearer <token>` _(requerido)_

**Request**
```json
{
  "machineName": "LAPTOP-JGARCIA",
  "appVersion": "1.0.0",
  "ipAddress": "192.168.1.42"
}
```

**Response `201`** (o `200` si ya existía)
```json
{
  "data": {
    "id": "d1b2c3d4-...",
    "machineName": "LAPTOP-JGARCIA",
    "userId": "a1b2c3d4-...",
    "appVersion": "1.0.0",
    "lastSeen": "2024-11-20T14:30:00Z",
    "createdAt": "2024-11-01T09:00:00Z"
  }
}
```

---

### `PATCH /devices/heartbeat`

Actualiza el campo `last_seen` del dispositivo. La desktop app lo llama en cada ciclo
de sync (cada 60 minutos) junto con el fetch de config.

**Headers:** `Authorization: Bearer <token>` _(requerido)_

**Request**
```json
{
  "deviceId": "d1b2c3d4-...",
  "appVersion": "1.0.0"
}
```

**Response `200`**
```json
{
  "data": {
    "lastSeen": "2024-11-20T15:30:00Z"
  }
}
```

---

### `POST /reminder-logs`

Registra que se mostró un recordatorio. La desktop app lo llama después de mostrar
cada popup (fire-and-forget, el cliente no espera respuesta para cerrar el popup).

**Headers:** `Authorization: Bearer <token>` _(requerido)_

**Request**
```json
{
  "deviceId": "d1b2c3d4-...",
  "messageId": "m1b2c3d4-...",
  "shownAt": "2024-11-20T14:30:00Z"
}
```

**Response `201`**
```json
{
  "data": {
    "id": "r1b2c3d4-..."
  }
}
```

---

## Admin — Schedules

Todos los endpoints `/admin/*` requieren `role: admin` en el JWT.

### `GET /admin/schedules`

Lista todos los schedules, el activo primero.

**Query params**
- `page` (default: 1)
- `limit` (default: 20)

**Response `200`**
```json
{
  "data": [
    {
      "id": "s1b2c3d4-...",
      "label": "Configuración estándar",
      "durationSeconds": 30,
      "times": ["10:00", "12:00", "15:00"],
      "isActive": true,
      "createdBy": { "id": "...", "username": "admin" },
      "createdAt": "2024-11-01T09:00:00Z",
      "updatedAt": "2024-11-10T11:00:00Z"
    }
  ],
  "meta": {
    "timestamp": "2024-11-20T14:30:00Z",
    "pagination": { "page": 1, "limit": 20, "total": 3 }
  }
}
```

---

### `POST /admin/schedules`

Crea un nuevo schedule. No lo activa automáticamente.

**Request**
```json
{
  "label": "Configuración maratón",
  "durationSeconds": 20,
  "times": ["10:00", "12:00", "15:00"]
}
```

**Validaciones**
- `durationSeconds`: entero, entre 5 y 300
- `label`: string, max 100 chars, requerido
- `times`: array requerido, al menos un valor `HH:mm`, sin duplicados

**Response `201`** — objeto Schedule creado

---

### `PATCH /admin/schedules/:id`

Actualiza campos de un schedule. No se puede editar el schedule activo sin desactivarlo primero.

**Request** — todos los campos son opcionales
```json
{
  "label": "Configuración maratón v2",
  "durationSeconds": 20,
  "times": ["09:00", "13:00"]
}
```

**Response `200`** — objeto Schedule actualizado

**Error** `409` si se intenta editar el schedule activo directamente. Desactívalo primero
con el endpoint de activación.

---

### `POST /admin/schedules/:id/activate`

Activa un schedule y desactiva el que estaba activo. Solo puede haber un schedule activo a la vez.

**Response `200`**
```json
{
  "data": {
    "activated": { "id": "s2b2c3d4-...", "isActive": true },
    "deactivated": { "id": "s1b2c3d4-...", "isActive": false }
  }
}
```

---

### `DELETE /admin/schedules/:id`

Elimina un schedule. No se puede eliminar el schedule activo.

**Response `204`** — sin cuerpo

**Error** `409` si se intenta eliminar el schedule activo.

---

## Admin — Messages

### `GET /admin/messages`

Lista todos los mensajes.

**Query params**
- `isActive` (boolean, opcional) — filtrar por estado
- `page`, `limit`

**Response `200`**
```json
{
  "data": [
    {
      "id": "m1b2c3d4-...",
      "content": "¡Es hora de moverse! Haz unos estiramientos de cuello.",
      "isActive": true,
      "createdAt": "2024-11-01T09:00:00Z",
      "updatedAt": "2024-11-01T09:00:00Z"
    }
  ],
  "meta": { "pagination": { "total": 12 } }
}
```

---

### `POST /admin/messages`

Crea un nuevo mensaje. Se agrega al pool activo inmediatamente si `isActive: true`.

**Request**
```json
{
  "content": "Hidratación: ¿cuándo tomaste agua por última vez?",
  "isActive": true
}
```

**Validaciones**
- `content`: string, entre 10 y 300 caracteres, requerido
- `isActive`: boolean, default `true`

**Response `201`** — objeto Message creado

---

### `PATCH /admin/messages/:id`

Actualiza contenido o estado de un mensaje.

**Request** — campos opcionales
```json
{
  "content": "Hidratación: tómate un vaso de agua ahora.",
  "isActive": false
}
```

**Response `200`** — objeto Message actualizado

---

### `DELETE /admin/messages/:id`

Elimina un mensaje permanentemente. Mantiene el log histórico (solo borra el mensaje,
no los `reminder_logs` que lo referencian — usar soft delete o FK con `SET NULL`).

**Response `204`** — sin cuerpo

---

## Admin — Users

### `GET /admin/users`

Lista todos los usuarios del sistema.

**Response `200`**
```json
{
  "data": [
    {
      "id": "a1b2c3d4-...",
      "username": "jgarcia",
      "email": "jgarcia@empresa.com",
      "role": "user",
      "isActive": true,
      "createdAt": "2024-10-01T09:00:00Z"
    }
  ]
}
```

---

### `POST /admin/users`

Crea un nuevo usuario. El password inicial se envía y el usuario deberá cambiarlo
(o se puede implementar "primer login" flow).

**Request**
```json
{
  "username": "mlopez",
  "email": "mlopez@empresa.com",
  "password": "temporal123",
  "role": "user"
}
```

**Validaciones**
- `username`: string, 3-50 chars, solo alfanumérico + guiones, único
- `email`: email válido, único
- `password`: mínimo 8 chars
- `role`: enum `"user"` | `"admin"`

**Response `201`** — objeto User (sin password_hash)

**Error** `409` si username o email ya existen.

---

### `PATCH /admin/users/:id`

Actualiza datos de un usuario. Para cambiar password, usar endpoint dedicado.

**Request**
```json
{
  "email": "nuevo@empresa.com",
  "role": "admin",
  "isActive": false
}
```

**Response `200`** — objeto User actualizado

---

### `DELETE /admin/users/:id`

Soft delete: marca el usuario como inactivo, no elimina el registro.
No se puede eliminar el propio usuario (el admin logueado).

**Response `204`** — sin cuerpo

---

## Admin — Devices

### `GET /admin/devices`

Lista todos los dispositivos registrados con su usuario asociado.

**Query params**
- `status`: `"active"` (last_seen < 2h) | `"inactive"` | todos (default)
- `userId`: filtrar por usuario
- `page`, `limit`

**Response `200`**
```json
{
  "data": [
    {
      "id": "d1b2c3d4-...",
      "machineName": "LAPTOP-JGARCIA",
      "ipAddress": "192.168.1.42",
      "appVersion": "1.0.0",
      "lastSeen": "2024-11-20T14:00:00Z",
      "status": "active",
      "user": {
        "id": "a1b2c3d4-...",
        "username": "jgarcia",
        "email": "jgarcia@empresa.com"
      },
      "createdAt": "2024-10-01T09:00:00Z"
    }
  ]
}
```

---

## Admin — Reports

### `GET /admin/reports/reminders`

Log de recordatorios mostrados, con filtros. Útil para auditar cumplimiento.

**Query params**
- `from`: ISO date — inicio del rango (default: hace 7 días)
- `to`: ISO date — fin del rango (default: ahora)
- `deviceId`: filtrar por dispositivo
- `userId`: filtrar por usuario
- `page`, `limit`

**Response `200`**
```json
{
  "data": [
    {
      "id": "r1b2c3d4-...",
      "shownAt": "2024-11-20T14:30:00Z",
      "message": {
        "id": "m1b2c3d4-...",
        "content": "¡Es hora de moverse!"
      },
      "device": {
        "id": "d1b2c3d4-...",
        "machineName": "LAPTOP-JGARCIA"
      },
      "user": {
        "id": "a1b2c3d4-...",
        "username": "jgarcia"
      }
    }
  ],
  "meta": {
    "pagination": { "total": 87 },
    "summary": {
      "totalReminders": 87,
      "uniqueDevices": 12,
      "periodFrom": "2024-11-13T00:00:00Z",
      "periodTo": "2024-11-20T23:59:59Z"
    }
  }
}
```

---

## Modelos de datos (PostgreSQL)

```sql
-- Usuarios del sistema
CREATE TABLE users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username        VARCHAR(50) UNIQUE NOT NULL,
  email           VARCHAR(255) UNIQUE NOT NULL,
  password_hash   TEXT NOT NULL,
  role            VARCHAR(10) NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  is_active       BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Equipos donde está instalada la app
CREATE TABLE devices (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id),
  machine_name    VARCHAR(255) NOT NULL,
  ip_address      INET,
  app_version     VARCHAR(20),
  last_seen       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, machine_name)
);

-- Configuraciones de recordatorio (solo una activa a la vez)
CREATE TABLE schedules (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label               VARCHAR(100) NOT NULL,
  duration_seconds    INTEGER NOT NULL CHECK (duration_seconds BETWEEN 5 AND 300),
  is_active           BOOLEAN NOT NULL DEFAULT false,
  created_by          UUID REFERENCES users(id),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE schedule_times (
  schedule_id         UUID NOT NULL REFERENCES schedules(id) ON DELETE CASCADE,
  daily_time          VARCHAR(5) NOT NULL,
  PRIMARY KEY (schedule_id, daily_time)
);

-- Garantiza que solo haya un schedule activo a la vez
CREATE UNIQUE INDEX one_active_schedule ON schedules (is_active) WHERE is_active = true;

-- Pool de mensajes para el popup
CREATE TABLE messages (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content     TEXT NOT NULL,
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Log de recordatorios mostrados
CREATE TABLE reminder_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id   UUID REFERENCES devices(id) ON DELETE SET NULL,
  message_id  UUID REFERENCES messages(id) ON DELETE SET NULL,
  shown_at    TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_reminder_logs_shown_at ON reminder_logs(shown_at DESC);

-- Sesiones persistidas para refresh token
CREATE TABLE auth_sessions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES users(id),
  device_id           UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  refresh_token_hash  TEXT NOT NULL,
  expires_at          TIMESTAMPTZ NOT NULL,
  revoked_at          TIMESTAMPTZ,
  last_used_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_auth_sessions_user_id ON auth_sessions(user_id);
CREATE INDEX idx_auth_sessions_device_id ON auth_sessions(device_id);
```

---

## Variables de entorno

```env
# App
NODE_ENV=production
PORT=3000

# Database
DATABASE_URL=postgresql://user:password@host:5432/pausas_activas

# JWT
JWT_SECRET=tu-secreto-muy-largo-aqui
JWT_EXPIRES_IN=30d

# CORS — dominio del admin panel
CORS_ORIGIN=https://admin.pausas.empresa.com
```

# API de Pausas Activas

Backend REST del sistema **Pausas Activas**. Gestiona autenticación, dispositivos, configuración, administración y reportes.

## Stack

- Node.js 20
- Express 4
- PostgreSQL 16
- JWT access tokens + refresh tokens persistidos
- Zod para validación
- `pg` para acceso a base de datos

## Alcance actual

### Autenticación

- `POST /v1/auth/register-device`
- `POST /v1/auth/login`
- `POST /v1/auth/refresh`
- `POST /v1/auth/logout`

### Desktop app

- `GET /v1/config`
- `POST /v1/devices/register`
- `PATCH /v1/devices/heartbeat`
- `POST /v1/reminder-logs`

### Administración

- `GET /v1/admin/schedules`
- `POST /v1/admin/schedules`
- `PATCH /v1/admin/schedules/:id`
- `POST /v1/admin/schedules/:id/activate`
- `DELETE /v1/admin/schedules/:id`
- `GET /v1/admin/messages`
- `POST /v1/admin/messages`
- `PATCH /v1/admin/messages/:id`
- `DELETE /v1/admin/messages/:id`
- `GET /v1/admin/users`
- `POST /v1/admin/users`
- `PATCH /v1/admin/users/:id`
- `DELETE /v1/admin/users/:id`
- `GET /v1/admin/devices`
- `GET /v1/admin/reports/reminders`
- `GET /v1/health`

## Variables de entorno

Copiá `api/.env.example` a `api/.env`.

| Variable | Descripción | Default |
| --- | --- | --- |
| `PORT` | Puerto HTTP de la API | `3000` |
| `DATABASE_URL` | Cadena de conexión PostgreSQL | — |
| `JWT_SECRET` | Secreto para firma de tokens | `development-secret` |
| `ACCESS_TOKEN_TTL_MINUTES` | Duración del access token | `720` |
| `REFRESH_TOKEN_TTL_DAYS` | Duración del refresh token | `30` |

Ejemplo:

```env
PORT=3000
DATABASE_URL=postgres://postgres:postgres@localhost:5432/pausas_activas
JWT_SECRET=replace-with-a-long-random-secret
ACCESS_TOKEN_TTL_MINUTES=720
REFRESH_TOKEN_TTL_DAYS=30
```

## Instalación

```bash
cd api
npm install
```

## Base de datos

Crear la base y luego ejecutar:

```bash
npm run migrate
npm run seed
```

El seed crea un usuario administrador de desarrollo:

- **Email:** `dev-admin@local.test`
- **Contraseña:** `dev-admin-1234`

## Ejecutar en desarrollo

```bash
npm run dev
```

## Ejecutar en modo normal

```bash
npm start
```

Base URL local:

```text
http://localhost:3000/v1
```

## Tests

```bash
npm test
```

Los tests usan `pg-mem` para simular PostgreSQL en memoria.

## Estructura principal

```text
src/
├── config/         # Lectura de variables de entorno
├── controllers/    # Capa HTTP
├── db/             # Pool y utilidades de base de datos
├── middlewares/    # Auth, validación y manejo de errores
├── repositories/   # Acceso a datos
├── routes/         # Definición de endpoints
├── schemas/        # Validaciones Zod
├── services/       # Lógica de negocio
└── lib/            # Helpers transversales
```

## Documentación relacionada

- `docs/admin-web-api.md`
- `docs/desktop-api.md`
- `docs/admin-schedule-api-changes.md`
- `docs/desktop-config-api-changes.md`
- `SPEC.md`
- `TASKS.md`
- `TASKS_PHASE_2.md`

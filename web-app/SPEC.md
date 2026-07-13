# Admin Panel Web — Especificación Frontend

## Visión general

Panel de administración web para gestionar la configuración de pausas activas: schedules,
mensajes, usuarios y monitoreo de dispositivos instalados. Solo accesible para usuarios
con `role: admin`.

---

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Framework | React 18 + TypeScript |
| Routing | React Router v6 |
| Data fetching | TanStack Query (react-query) v5 |
| HTTP client | Axios |
| Formularios | React Hook Form + Zod |
| Estilos | Tailwind CSS v3 |
| Componentes UI | shadcn/ui |
| Iconos | Lucide React |
| Build | Vite |
| Linting | ESLint + Prettier |

---

## Estructura de carpetas

```
src/
├── api/                    # Funciones de llamada a la API
│   ├── auth.ts
│   ├── schedules.ts
│   ├── messages.ts
│   ├── users.ts
│   ├── devices.ts
│   └── reports.ts
├── components/
│   ├── layout/
│   │   ├── AppShell.tsx    # Sidebar + header + outlet
│   │   ├── Sidebar.tsx
│   │   └── TopBar.tsx
│   └── ui/                 # Componentes shadcn generados aquí
├── hooks/
│   ├── useAuth.ts
│   └── useToast.ts
├── pages/
│   ├── Login.tsx
│   ├── Dashboard.tsx
│   ├── Schedules.tsx
│   ├── Messages.tsx
│   ├── Users.tsx
│   ├── Devices.tsx
│   └── Reports.tsx
├── store/
│   └── authStore.ts        # Zustand (o Context) para auth state
├── types/
│   └── api.ts              # Tipos TypeScript de los modelos
└── main.tsx
```

---

## Autenticación

### Flujo

1. El usuario accede a cualquier ruta protegida.
2. Si no hay token en `localStorage`, redirige a `/login`.
3. En `/login`, `POST /auth/login` → guarda token y datos del usuario en `authStore`.
4. Axios interceptor agrega `Authorization: Bearer <token>` a cada request.
5. Si la API devuelve `401`, el interceptor limpia el store y redirige a `/login`.
6. El token se renueva automáticamente (`POST /auth/refresh`) 5 minutos antes de expirar.

### authStore (Zustand)

```typescript
interface AuthState {
  token: string | null
  user: { id: string; username: string; role: string } | null
  login: (token: string, user: User) => void
  logout: () => void
}
```

### Rutas protegidas

```tsx
// Solo admins pueden acceder. Si role !== 'admin', redirige a /login.
<Route element={<ProtectedRoute requiredRole="admin" />}>
  <Route path="/dashboard" element={<Dashboard />} />
  ...
</Route>
```

---

## Rutas

| Path | Componente | Descripción |
|---|---|---|
| `/` | — | Redirect a `/dashboard` |
| `/login` | `Login` | Formulario de acceso |
| `/dashboard` | `Dashboard` | Resumen general y KPIs |
| `/schedules` | `Schedules` | Gestión de configuraciones |
| `/messages` | `Messages` | Gestión del pool de mensajes |
| `/users` | `Users` | Gestión de usuarios |
| `/devices` | `Devices` | Monitor de dispositivos instalados |
| `/reports` | `Reports` | Log de recordatorios mostrados |

---

## Layout principal (AppShell)

Todas las rutas protegidas se renderizan dentro de `AppShell`, que tiene:

- **Sidebar izquierdo** (240px) con navegación y logo.
- **TopBar** con el nombre del usuario logueado y botón de logout.
- **Outlet** para el contenido de cada página.

### Sidebar — ítems de navegación

```
┌──────────────────────────┐
│  Pausas Activas  🌿      │
├──────────────────────────┤
│  Dashboard               │
│  Schedules               │
│  Mensajes                │
│  Usuarios                │
│  Dispositivos            │
│  Reportes                │
├──────────────────────────┤
│  [usuario logueado]      │
│  Cerrar sesión           │
└──────────────────────────┘
```

---

## Páginas

### Login (`/login`)

Pantalla centrada, sin sidebar. Campos: username y password.

**Comportamiento**
- Muestra error inline si credenciales incorrectas (no toast, para evitar desaparecer antes de que el usuario lo lea).
- Deshabilita el botón "Ingresar" mientras hace el request.
- Redirect automático a `/dashboard` si ya hay sesión válida.

**Validaciones (Zod)**
```typescript
const loginSchema = z.object({
  username: z.string().min(1, 'Requerido'),
  password: z.string().min(1, 'Requerido'),
})
```

---

### Dashboard (`/dashboard`)

Vista de resumen ejecutivo. No requiere interacción del usuario.

**KPI Cards (fila superior)**

| Card | Valor | Fuente |
|---|---|---|
| Dispositivos activos | N equipos con last_seen < 2h | `GET /admin/devices?status=active` |
| Total instalaciones | N equipos totales | `GET /admin/devices` (meta.total) |
| Schedule activo | Label + frecuencia actual | `GET /config` |
| Mensajes en pool | N mensajes activos | `GET /admin/messages?isActive=true` |

**Tabla — Dispositivos vistos recientemente**

Columnas: Equipo, Usuario, Hace cuánto tiempo (relativo, ej. "hace 23 min"), Versión app.
Máximo 8 filas. Link "Ver todos →" al final.

**Acción rápida**

Botón "Cambiar schedule" abre un drawer/modal para activar otro schedule sin salir del dashboard.

---

### Schedules (`/schedules`)

Gestión de configuraciones de recordatorio.

**Vista principal**

Lista de cards, una por schedule. La activa va primero con un badge verde "Activo".
Cada card muestra: label, frecuencia, duración, fecha de creación, botones de acción.

**Acciones por schedule**

| Acción | Condición | Comportamiento |
|---|---|---|
| Activar | Solo schedules inactivos | `POST /admin/schedules/:id/activate`, toast "Schedule activado" |
| Editar | Solo schedules inactivos | Abre modal de edición |
| Eliminar | Solo schedules inactivos | Confirm dialog → `DELETE /admin/schedules/:id` |

**Modal de creación/edición**

Campos:
- `label` — texto, requerido
- `frequencyMinutes` — número, 5–480, con helper text "Cada cuántos minutos aparece el recordatorio"
- `durationSeconds` — número, 5–300, con helper text "Cuántos segundos permanece visible el popup"

Vista previa inline: "El popup aparecerá cada **45 minutos** y se cerrará automáticamente a los **30 segundos**."

---

### Messages (`/messages`)

Gestión del pool de mensajes que aparecen aleatoriamente en el popup.

**Vista principal**

Tabla con columnas: Mensaje (truncado a 80 chars con tooltip), Estado (badge Activo/Inactivo),
Fecha creación, Acciones.

**Acciones por mensaje**

| Acción | Endpoint |
|---|---|
| Activar/Desactivar (toggle) | `PATCH /admin/messages/:id` con `{ isActive: !current }` |
| Editar | Abre modal inline (edición en la misma fila o modal pequeño) |
| Eliminar | Confirm dialog → `DELETE /admin/messages/:id` |

**Modal de creación**

Campo único: textarea de texto libre (10–300 caracteres).
Contador de caracteres visible en tiempo real.
Checkbox "Activar inmediatamente" (default: checked).

**Estado vacío**

Si no hay mensajes activos, mostrar banner de advertencia:
"No hay mensajes activos. Los popups no mostrarán contenido hasta que actives al menos un mensaje."

---

### Users (`/users`)

Gestión de cuentas de acceso a la app desktop y al panel admin.

**Vista principal**

Tabla con columnas: Usuario, Email, Rol (badge Admin/Usuario), Estado (badge Activo/Inactivo),
Fecha alta, Acciones.

**Acciones**

| Acción | Endpoint | Notas |
|---|---|---|
| Crear usuario | `POST /admin/users` | Abre modal de creación |
| Cambiar rol | `PATCH /admin/users/:id` | Dropdown inline |
| Activar/Desactivar | `PATCH /admin/users/:id` | No se puede desactivar el propio usuario |
| Eliminar | — | No implementar eliminación real; solo desactivar |

**Modal de creación**

Campos: username, email, password inicial, rol (selector: Admin / Usuario).
El admin puede copiar el link "Primeros pasos" que se le enviaría al usuario nuevo si se integra email (opcional en v1).

---

### Devices (`/devices`)

Monitor de todas las instalaciones. Solo lectura desde el panel (los dispositivos se
registran automáticamente desde la desktop app).

**Vista principal**

Tabla con columnas: Equipo (machine_name), Usuario, IP, Versión app, Último contacto, Estado.

**Columna "Estado"**

- 🟢 **Activo** — `last_seen` hace menos de 2 horas
- 🟡 **Inactivo reciente** — entre 2h y 24h
- 🔴 **Inactivo** — más de 24h sin contacto

**Filtros**

- Por estado (todos / activo / inactivo)
- Por usuario (select con buscador)
- Búsqueda por nombre de equipo (filtro local en el cliente)

**Sin acciones de edición.** El admin solo visualiza. Si necesita revocar acceso a un
equipo, lo hace desactivando el usuario desde `/users`.

---

### Reports (`/reports`)

Log de auditoría de recordatorios mostrados.

**Filtros (panel superior)**

- Rango de fechas: date pickers (from / to), default últimos 7 días
- Dispositivo: select con buscador (opcional)
- Usuario: select con buscador (opcional)
- Botón "Aplicar filtros" — dispara nueva query

**Resumen numérico (cards pequeñas)**

- Total de recordatorios en el período
- Dispositivos únicos
- Mensaje más frecuente (con su texto)

**Tabla de logs**

Columnas: Fecha y hora, Usuario, Equipo, Mensaje mostrado (truncado), Ver mensaje completo (tooltip).
Ordenada por `shownAt` descendente.

**Exportar a CSV**

Botón "Exportar CSV" que genera localmente la tabla filtrada. Usa la librería `papaparse`.
Columnas: fecha, usuario, equipo, mensaje.

---

## Manejo de estado y datos

### TanStack Query — patrones por recurso

```typescript
// Ejemplo: schedules
export const scheduleKeys = {
  all: ['schedules'] as const,
  active: () => [...scheduleKeys.all, 'active'] as const,
}

export function useSchedules() {
  return useQuery({
    queryKey: scheduleKeys.all,
    queryFn: () => api.get('/admin/schedules').then(r => r.data.data),
    staleTime: 1000 * 30,  // 30 segundos
  })
}

export function useActivateSchedule() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.post(`/admin/schedules/${id}/activate`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: scheduleKeys.all })
      toast.success('Schedule activado correctamente')
    },
  })
}
```

### Toasts y confirmaciones

- Operaciones exitosas (crear, editar, activar): toast verde, 3 segundos.
- Operaciones destructivas (eliminar): dialog de confirmación con el texto "Esta acción no se puede deshacer. ¿Confirmas que quieres eliminar [nombre]?"
- Errores de red: toast rojo persistente con mensaje del `error.message` de la API.

---

## Configuración de Axios

```typescript
// src/api/client.ts
import axios from 'axios'
import { authStore } from '../store/authStore'

export const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: { 'Content-Type': 'application/json' },
})

// Request interceptor: agrega token
client.interceptors.request.use(config => {
  const token = authStore.getState().token
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Response interceptor: maneja 401
client.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      authStore.getState().logout()
      window.location.replace('/login')
    }
    return Promise.reject(err)
  }
)
```

---

## Variables de entorno

```env
VITE_API_URL=https://api.pausas.empresa.com/v1
```

---

## Build y deploy

```bash
# Desarrollo
npm run dev

# Build de producción
npm run build
# Genera: dist/

# Preview local del build
npm run preview
```

El build genera archivos estáticos en `dist/`. Se puede servir desde el mismo servidor
Express de la API con `express.static('dist')`, o desde un servidor Nginx/Caddy separado.

### Configuración de Nginx (ejemplo mínimo)

```nginx
server {
  listen 80;
  server_name admin.pausas.empresa.com;
  root /var/www/pausas-admin/dist;

  location / {
    try_files $uri $uri/ /index.html;  # SPA fallback
  }
}
```
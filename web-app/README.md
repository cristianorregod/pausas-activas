# Panel Web de Pausas Activas

Frontend administrativo del sistema **Pausas Activas**. Permite operar schedules, mensajes, usuarios, dispositivos y reportes desde una interfaz web.

## Stack

- React 18
- TypeScript
- Vite
- React Router
- TanStack Query
- Axios
- React Hook Form + Zod
- Tailwind CSS
- shadcn/ui
- Zustand

## Funcionalidades principales

- login con email y contraseña,
- dashboard con métricas operativas,
- gestión de schedules con horarios fijos,
- administración de mensajes del popup,
- gestión de usuarios,
- monitoreo de dispositivos y estado de actividad,
- reportes de recordatorios con exportación CSV.

## Requisitos

- Node.js 20+
- API levantada y accesible

## Configuración

El proyecto usa `VITE_API_URL`.

Archivo actual:

```env
VITE_API_URL=http://localhost:3000/v1
```

## Scripts

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Levanta el panel en modo desarrollo |
| `npm run build` | Compila TypeScript y genera build de producción |
| `npm run preview` | Sirve localmente el build generado |
| `npm run lint` | Ejecuta ESLint |

## Desarrollo local

```bash
cd web-app
npm install
npm run dev
```

## Módulos principales

### Autenticación

- manejo de sesión con Zustand persistido,
- interceptor Axios con bearer token,
- refresh automático ante `401` cuando hay refresh token válido,
- redirección a `/login` si la sesión expira.

### Secciones del panel

- `Dashboard`: KPIs y alertas operativas.
- `Schedules`: alta, edición, activación y baja de configuraciones.
- `Messages`: mantenimiento del pool de mensajes.
- `Users`: administración de usuarios y roles.
- `Devices`: filtros por estado, usuario y equipo.
- `Reports`: filtros por fecha, usuario, dispositivo y exportación CSV.

## Estructura principal

```text
src/
├── api/             # Llamadas HTTP por recurso
├── components/      # Layout, formularios y UI reusable
├── hooks/           # Hooks de React Query y utilidades
├── pages/           # Pantallas principales
├── store/           # Estado global de autenticación
├── types/           # Tipos de la API
└── lib/             # Formateadores y helpers
```

## Build de producción

```bash
npm run build
```

Los archivos generados quedan en `web-app/dist/`.

## Documentación relacionada

- `SPEC.md`
- `admin_web_api.md`
- `api_changes.md`

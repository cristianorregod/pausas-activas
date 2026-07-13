# Pausas Activas

Repositorio principal del sistema **Pausas Activas** para IDICO. El proyecto está dividido en tres aplicaciones que trabajan sobre el mismo dominio:

- **API backend** para autenticación, configuración, administración y reportes.
- **Panel web** para administrar schedules, mensajes, usuarios, dispositivos y reportes.
- **App de escritorio** para mostrar recordatorios en segundo plano a los usuarios finales.

## Estructura del repositorio

```text
.
├── api/        # Backend Node.js + Express + PostgreSQL
├── web-app/    # Panel admin React + Vite
└── desk-app/   # App de escritorio Electron
```

## Aplicaciones incluidas

| App | Carpeta | Propósito |
| --- | --- | --- |
| API | `api/` | Expone endpoints de auth, configuración, administración y reminder logs |
| Web admin | `web-app/` | Panel para operación interna y monitoreo |
| Desktop | `desk-app/` | Cliente Electron que corre en tray y muestra pausas activas |

## Requisitos

- Node.js 20+
- npm 10+ (o equivalente)
- PostgreSQL 16+ para la API
- Windows para validar el empaquetado final de `desk-app`

## Puesta en marcha rápida

### 1. Levantar la API

```bash
cd api
cp .env.example .env
npm install
npm run migrate
npm run seed
npm run dev
```

La API queda disponible en `http://localhost:3000/v1`.

Credenciales de desarrollo generadas por el seed:

- **Email:** `dev-admin@local.test`
- **Contraseña:** `dev-admin-1234`

### 2. Levantar el panel web

```bash
cd web-app
npm install
npm run dev
```

Por defecto consume `http://localhost:3000/v1` usando `VITE_API_URL` definido en `web-app/.env`.

### 3. Levantar la app de escritorio

```bash
cd desk-app
npm install
npm run dev
```

La app desktop apunta por defecto a `http://localhost:3000/v1`. Si necesitás otro backend, podés definir `PAUSAS_API_URL` antes de iniciar.

## Importante sobre desarrollo local

- `web-app` y `desk-app` usan Vite en desarrollo.
- `desk-app` fija el puerto `5173` con `strictPort: true`.
- Si querés correr **web** y **desktop** al mismo tiempo, conviene cambiar el puerto de una de las dos apps.

## Documentación por app

- `api/README.md`
- `web-app/README.md`
- `desk-app/README.md`

## Documentos útiles

- `api/docs/admin-web-api.md`
- `api/docs/desktop-api.md`
- `api/docs/admin-schedule-api-changes.md`
- `api/docs/desktop-config-api-changes.md`
- `web-app/SPEC.md`
- `desk-app/SPEC.md`
- `desk-app/PLAN.md`

## Estado funcional del sistema

Actualmente el sistema contempla:

- autenticación con access token y refresh token,
- alta/login de dispositivo desktop,
- configuración de horarios fijos diarios,
- pool de mensajes para popups,
- heartbeat de dispositivos,
- registro de recordatorios mostrados,
- panel administrativo con reportes y exportación CSV.

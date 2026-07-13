# Desktop App de Pausas Activas

Cliente de escritorio construido con **Electron + React + TypeScript**. Corre en segundo plano, mantiene sesión local, sincroniza configuración contra la API y muestra popups de pausas activas según horarios fijos.

## Qué hace esta app

- registra el dispositivo usando email,
- guarda sesión localmente con `electron-store`,
- consulta la configuración activa desde la API,
- programa popups con horarios diarios `HH:mm`,
- envía heartbeat periódico del dispositivo,
- registra cada recordatorio mostrado,
- vive en el system tray y permite forzar una pausa manual.

## Stack

- Electron 28
- React 18
- TypeScript
- Vite
- Axios
- electron-store
- electron-builder

## Requisitos

- Node.js 20+
- API disponible en `http://localhost:3000/v1` o en la URL configurada en `PAUSAS_API_URL`
- Windows para validar el instalador final

## Scripts

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Levanta renderer, compila main y abre Electron |
| `npm run build` | Genera renderer + main para producción |
| `npm run dist` | Empaqueta la app con `electron-builder` |
| `npm run lint` | Ejecuta ESLint |
| `npm run format` | Formatea el proyecto con Prettier |

## Desarrollo local

```bash
cd desk-app
npm install
npm run dev
```

Si necesitás apuntar a otra API:

```bash
PAUSAS_API_URL=http://localhost:3000/v1 npm run dev
```

## Notas de desarrollo

- El renderer usa Vite en el puerto `5173` con `strictPort: true`.
- Si corrés `web-app` al mismo tiempo, vas a tener conflicto de puerto salvo que cambies uno de los dos.
- En desarrollo, la app carga `login.html` y `popup.html` desde el dev server.
- En producción, carga los archivos compilados desde `dist/`.

## Flujo funcional

1. Si no hay sesión local, abre la ventana de login.
2. El login usa `auth/register-device` con email, nombre de máquina y versión de app.
3. Guarda tokens, usuario, dispositivo y config en `electron-store`.
4. Crea el tray e inicia timers.
5. Recalcula el próximo popup según `schedule.times`.
6. Cada hora sincroniza config, heartbeat y refresh de token si hace falta.

## Estructura principal

```text
src/
├── main/
│   ├── app.ts         # Lifecycle de Electron, ventanas y tray
│   ├── api-client.ts  # Cliente HTTP e interceptores
│   ├── preload.ts     # API segura expuesta al renderer
│   ├── store.ts       # Persistencia local
│   └── timers.ts      # Popup timer + sync timer
└── renderer/
    ├── login/         # UI de login
    ├── popup/         # UI del recordatorio
    ├── login.html
    └── popup.html
```

## Empaquetado

```bash
npm run dist
```

La configuración de build está en `electron-builder.yml`.

> Nota: el empaquetado espera recursos dentro de `assets/` según `electron-builder.yml`.

## Documentación relacionada

- `SPEC.md`
- `PLAN.md`
- `api.md`
- `api_changes.md`

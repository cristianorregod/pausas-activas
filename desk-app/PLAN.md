# Plan de implementación — Pausas Activas (Desktop App)

Este plan reconcilia `SPEC.md` (arquitectura Electron) con `api.md` (contrato real del
backend) y con el wireframe de diseño (`Wireframe App Pausas Activas.dc.html`,
proyecto Claude Design `176b0ba2-4762-4e84-b48f-095ecd886e2a`). Donde los tres
documentos no coincidían, se aplicaron las decisiones confirmadas más abajo.

---

## 1. Decisiones confirmadas (reemplazan al SPEC.md original)

| # | Punto en conflicto | Decisión |
|---|---|---|
| 1 | Login username/password vs. `register-device` (solo email) | Auth **machine-to-app**, sin password. Un solo campo: email. |
| 2 | Access token ejemplo de 15 min vs. sync cada 60 min | El token real dura **12 h**. El sync timer de 60 min es correcto tal cual está en el SPEC; se agrega un chequeo de refresh proactivo dentro de ese mismo ciclo (ver §6). |
| 3 | Schema de `electron-store` no matcheaba la respuesta real | El store guarda **exactamente** los campos que devuelve la API (`accessToken`, `refreshToken`, `user.email`, `device.id`, etc.), sin inventar ni renombrar (ver §7). |
| 4 | Paso "Registra dispositivo" (`POST /devices/register`) después del login | **Se elimina** del flujo de primer login. `register-device` ya devuelve el `device` registrado. `POST /devices/register` queda reservado para altas de dispositivos adicionales (fuera de alcance de este plan). |
| 5 | Campo `ipAddress` requerido en los bodies | **Se omite del payload.** No se envía `ipAddress` en `register-device` ni en `devices/register`. |
| 6 (nueva, detectada en el wireframe) | Wireframe de Login dibuja Usuario + Contraseña | Se adapta a **un solo campo de email**, mismo estilo visual, copy de error ajustada (ver §8). |
| 7 (2026-07-12, `api_changes.md`) | Backend reemplazó `schedule.frequencyMinutes` por `schedule.times: string[]` (horarios fijos `HH:mm`) — breaking change post-implementación | El popup timer deja de ser un `setInterval` recurrente y pasa a ser una cadena de `setTimeout` que calcula el próximo horario fijo (hoy o mañana). `HH:mm` se interpreta en hora local de la máquina — el contrato no manda timezone (ver §6). |

---

## 2. Stack y arquitectura de procesos

Sin cambios respecto al SPEC.md: Electron 28+, React 18 + TS + Vite, `electron-store`
v10, Axios, IPC vía `contextBridge` (preload manual, no electron-trpc por simplicidad
inicial), `electron-builder`, ESLint + Prettier.

```
MAIN (Node.js)                          RENDERER (React, sandboxed)
├── app.ts        lifecycle/tray/windows ├── windows/Login
├── timers.ts     popup + sync timers    └── windows/Popup
├── api-client.ts axios + interceptor 401
└── store.ts      electron-store
        │
   preload.ts (contextBridge)
```

Se mantiene la regla de seguridad del SPEC: `contextIsolation: true`,
`nodeIntegration: false`, `sandbox: true`, sin `eval()`, canales IPC explícitos.

---

## 3. Contrato de API (fuente de verdad: `api.md`)

Base URL: `http://localhost:3000/v1` (configurable por env var en `api-client.ts`,
no hardcodeada, para poder apuntar a staging/producción).

### Tipos TS (mapean 1:1 la respuesta de la API — sin adaptar nombres)

```typescript
interface AuthResponse {
  accessToken: string
  accessTokenExpiresAt: string
  refreshToken: string
  refreshTokenExpiresAt: string
  user: { id: string; email: string; role: string }
  device: { id: string; machineName: string; appVersion: string; lastSeen: string }
}

interface RefreshResponse {
  accessToken: string
  accessTokenExpiresAt: string
  refreshToken: string
  refreshTokenExpiresAt: string
}

interface ConfigResponse {
  schedule: { id: string; times: string[]; durationSeconds: number; label: string }
  messages: Array<{ id: string | null; content: string }>
}

interface HeartbeatResponse {
  id: string
  userId: string
  machineName: string
  appVersion: string
  ipAddress: string | null
  lastSeen: string
  createdAt: string
  updatedAt: string
}
```

> Nota: `ConfigResponse` anida `schedule` — el SPEC.md original tenía un `config`
> plano (`frequencyMinutes`, `durationSeconds` sueltos). Se corrige acá porque la
> API real anida esos campos bajo `schedule` (api.md líneas 174-180).

### Llamadas (`api-client.ts`)

| Función | Endpoint | Auth |
|---|---|---|
| `registerDevice(email, machineName, appVersion)` | `POST /auth/register-device` | No |
| `refreshToken(refreshToken)` | `POST /auth/refresh` | No |
| `logout()` | `POST /auth/logout` | Bearer |
| `fetchConfig()` | `GET /config` | Bearer |
| `sendHeartbeat(deviceId, appVersion)` | `PATCH /devices/heartbeat` | Bearer |
| `logReminder(deviceId, messageId, shownAt)` | `POST /reminder-logs` | Bearer |

Interceptor de Axios en `api-client.ts`:
- Adjunta `Authorization: Bearer <accessToken>` a toda request salvo `register-device`
  y `refresh`.
- En respuesta `401`, intenta **un** refresh silencioso (`POST /auth/refresh` con el
  `refreshToken` guardado) y reintenta la request original una sola vez. Si el
  refresh también falla (401 — refresh token inválido/reusado, api.md línea 326),
  limpia el store y dispara `createLoginWindow()`.

---

## 4. Flujo de autenticación (revisado)

1. Usuario ingresa **email** en la Login Window.
2. Renderer llama `window.electronAPI.login(email)`.
3. Main process llama `POST /auth/register-device` con:
   ```json
   { "email": "...", "machineName": "<os.hostname()>", "appVersion": "<app.getVersion()>" }
   ```
   (sin `ipAddress`, decisión #5).
4. Guarda en `electron-store`: `auth.*`, `user.*`, `device.*` tal cual los devuelve
   la respuesta (decisión #3). **No** se llama `POST /devices/register` acá
   (decisión #4).
5. `GET /config` con el `accessToken` recién obtenido.
   - Si devuelve `404 NOT_FOUND` (sin schedule activo, api.md línea 325): cierra
     Login, crea Tray, pero **no** arranca `popupTimer` — muestra en el tray
     "Sin pausas configuradas" y reintenta en el próximo ciclo de sync. Este caso
     no estaba cubierto en la tabla de errores del SPEC original; se agrega en §9.
   - Si devuelve `200`: guarda `config`, cierra Login, crea Tray, arranca
     `scheduleNextPopup(schedule.times)` y `startSyncTimer()`.
6. `app.setLoginItemSettings({ openAtLogin: true, openAsHidden: true })`.

Errores de `register-device`:
- `422 VALIDATION_ERROR` → error inline bajo el campo email ("Ingresá un email válido").
- Timeout / sin red / `503` → banner "No pudimos conectar. Intentá de nuevo.".
- Cualquier otro error no-2xx → banner genérico.

> **Riesgo a señalar (no bloqueante, pero merece tu atención):** `register-device`
> crea el usuario automáticamente si el email no existe (api.md línea 36). Eso
> significa que **cualquier email** que se tipee en el Login queda habilitado para
> usar la app. Si no hay una validación de dominio corporativo del lado del
> backend, cualquier persona con la app instalada podría "loguearse" con un email
> inventado. Vale la pena confirmarlo con el equipo de backend antes de distribuir
> el instalador — no es algo que se resuelva del lado del cliente.

---

## 5. Logout

`window.electronAPI.logout()` → main process llama `POST /auth/logout` con el
bearer actual (`204 No Content`) → limpia `auth`, `user`, `device`, `config` del
store → destruye Tray y timers → `createLoginWindow()`.

---

## 6. Timers

### Popup timer — horarios fijos diarios (decisión #7, `api_changes.md`)

`GET /config` ya no devuelve `frequencyMinutes`; devuelve `schedule.times: string[]`
(`HH:mm`, ej. `["10:00", "12:00", "15:00"]`). No hay "cada N minutos" que reiniciar
con `setInterval` — hay que calcular el próximo horario fijo que no pasó todavía hoy
(o el primero de mañana si ya pasaron todos) y reprogramar con `setTimeout` cada vez
que dispara:

```typescript
function computeNextOccurrence(times: string[]): number | null {
  if (times.length === 0) return null
  const now = Date.now()

  const todayCandidates = times
    .map((hhmm) => toTodayDate(hhmm).getTime())
    .filter((t) => t > now)
    .sort((a, b) => a - b)

  if (todayCandidates.length > 0) return todayCandidates[0]

  // Ya pasaron todos los horarios de hoy: el primero de mañana.
  const [firstTomorrow] = [...times].sort()
  const next = toTodayDate(firstTomorrow)
  next.setDate(next.getDate() + 1)
  return next.getTime()
}

function scheduleNextPopup(times: string[]): void {
  if (popupTimer) clearTimeout(popupTimer)
  const next = computeNextOccurrence(times)
  nextPopupAt = next
  if (next === null) return

  const delay = Math.max(0, next - Date.now())
  popupTimer = setTimeout(() => {
    showPopup()
    scheduleNextPopup(times)
  }, delay)
}
```

`HH:mm` se interpreta en **hora local de la máquina del usuario** — el contrato no
manda timezone, es la única interpretación posible del lado del cliente. El delay
máximo hacia "mañana" es ~24h, muy por debajo del límite de `setTimeout` en Node
(~24.8 días), así que no hay riesgo de overflow.

Al disparar: `showPopup()` elige mensaje random, llama `POST /reminder-logs`
(fire-and-forget) con `{ deviceId, messageId, shownAt: new Date().toISOString() }`
— `messageId` puede ser `null` si se usó el mensaje de fallback local (api.md línea
303) — y se reprograma a sí mismo para el siguiente horario.

**"Forzar pausa ahora" cambia de semántica:** con horarios relativos (`frequencyMinutes`)
tenía sentido reiniciar el ciclo al forzar una pausa. Con horarios fijos, forzar una
pausa es solo `showPopup()` — el próximo horario programado no se toca, porque no es
relativo a "ahora".

### Sync timer — cada 60 min (decisión #2), con refresh proactivo agregado

```typescript
const SYNC_INTERVAL_MS = 60 * 60 * 1000
const REFRESH_SAFETY_MARGIN_MS = 2 * 60 * 60 * 1000 // 2h de margen

async function syncConfig() {
  try {
    const { accessTokenExpiresAt, refreshToken } = store.get('auth')
    if (new Date(accessTokenExpiresAt).getTime() - Date.now() < REFRESH_SAFETY_MARGIN_MS) {
      const rotated = await refreshTokenCall(refreshToken)
      store.set('auth', { ...store.get('auth'), ...rotated })
    }

    await sendHeartbeat(store.get('device.id'), app.getVersion())

    const currentTimes = store.get('config.schedule.times') ?? []
    const newConfig = await fetchConfig()
    store.set('config', newConfig)

    if (!sameTimes(newConfig.schedule.times, currentTimes)) {
      scheduleNextPopup(newConfig.schedule.times)
    }
  } catch (err) {
    console.warn('Sync fallido, usando config local:', err)
  }
}
```

`sameTimes` compara por valor (`JSON.stringify` de copias ordenadas) para no
reprogramar innecesariamente si el admin no tocó los horarios.

El refresh proactivo (margen de 2h sobre un token de 12h) es la red de seguridad
"programada"; el interceptor 401 de axios (§3) es la red de seguridad "reactiva".
Con ambas, el token nunca debería expirar en medio de un ciclo.

---

## 7. Persistencia local (`electron-store`) — schema real

```typescript
interface StoreSchema {
  auth: {
    accessToken: string
    accessTokenExpiresAt: string
    refreshToken: string
    refreshTokenExpiresAt: string
  }
  user: {
    id: string
    email: string
    role: string
  }
  device: {
    id: string
    machineName: string
    appVersion: string
    lastSeen: string
  }
  config: {
    schedule: { id: string; times: string[]; durationSeconds: number; label: string }
    messages: Array<{ id: string | null; content: string }>
  }
}
```

Encriptado con `encryptionKey` derivada del `machineId`, igual que en el SPEC
original. Ruta: `%APPDATA%/pausas-activas/pausas-activas.json`.

---

## 8. UI — tokens de diseño (del wireframe Claude Design)

Paleta extraída del wireframe (`Wireframe App Pausas Activas.dc.html`):

| Token | Valor | Uso |
|---|---|---|
| `--color-navy` | `#0B2B3C` | Header de Login, fondo de Popup, header de Tray menu |
| `--color-accent` | `#E8541E` | Botón primario, badges, "Forzar pausa ahora", countdown |
| `--color-card-bg` | `#fffdf8` | Fondo de tarjetas/cuerpo del Login |
| `--color-error` | `#c0392b` | Bordes/texto de error |
| `--color-error-bg` | `#fbeae7` | Fondo de banners de error |
| `--color-muted-on-navy` | `#9fc3d1` | Subtítulos sobre fondo navy |

> **Nota sobre tipografía:** el wireframe usa `Patrick Hand` y `Caveat` (fuentes
> cursivas tipo boceto). Es el estilo "sketch" propio de la herramienta de
> wireframing, **no** la tipografía final del producto. Para la UI real se
> recomienda una sans-serif del sistema (`system-ui` / `Inter`) — a confirmar con
> quien haya definido el manual de marca de IDICO, si existe uno.

### Login Window (380×480)
- Header navy con círculos decorativos, wordmark "IDICO" + subtítulo "// PAUSAS ACTIVAS".
- Cuerpo: **un solo campo** "Email corporativo" (adaptado, decisión #6), botón
  píldora naranja "Ingresar →", texto pequeño de versión.
- Estado de error: borde del campo en `--color-error`, banner
  `⚠ No pudimos verificar el email` sobre `--color-error-bg`.

### Popup Window (520×300)
- Fondo navy con círculos decorativos, botón minimizar "—" custom arriba a la derecha.
- Título "🧘 Pausa activa" (bold, blanco).
- Mensaje central, tipografía grande, color `--color-muted-on-navy`/blanco.
- Countdown: círculo relleno `--color-accent` con el número, esquina inferior derecha.

### Tray context menu (~270px)
- Header navy con punto de estado (naranja = online, gris = offline).
- Ítem no clickeable "Próxima pausa en: N min".
- "↻ Forzar pausa ahora" en `--color-accent`, bold.
- "Cerrar sesión", "Salir".
- Estado offline: banner `⚠ Sin conexión — usando config local` sobre
  `--color-error-bg`, punto de estado gris.

---

## 9. Manejo de errores (tabla actualizada)

| Situación | Comportamiento |
|---|---|
| Sin internet al arrancar | Usa config guardada en store. Si no hay config guardada, tray muestra "Sin conexión — pausas pausadas". |
| Token expirado durante ejecución | Interceptor 401 intenta refresh una vez; si falla, limpia store y abre Login. |
| Refresh token inválido/reusado | `401` inmediato → limpia store y abre Login (api.md línea 326). |
| API no disponible (503, timeout) | Reintento silencioso en el próximo ciclo de sync. Sigue mostrando popups con config local. |
| `GET /config` devuelve `404` (sin schedule activo) | Tray muestra "Sin pausas configuradas". No arranca `popupTimer`. Reintenta en cada sync. |
| Usuario cierra el popup antes del countdown | Se respeta; el timer de la próxima pausa se reinicia desde ese momento. |
| Cambio de frecuencia por el admin | Detectado en el próximo ciclo de sync (máx. 60 min de delay). |
| `422` en `register-device` | Error inline en el campo email, no se persiste nada. |

---

## 10. IPC / preload (revisado)

```typescript
// preload.ts
contextBridge.exposeInMainWorld('electronAPI', {
  login: (email: string) => ipcRenderer.invoke('auth:login', { email }),
  logout: () => ipcRenderer.invoke('auth:logout'),
  getPopupData: () => ipcRenderer.invoke('get-popup-data'),
  minimizePopup: () => ipcRenderer.send('popup-minimize'),
  countdownDone: () => ipcRenderer.send('popup-countdown-done'),
})
```

```typescript
// types/electron.d.ts
interface Window {
  electronAPI: {
    login: (email: string) => Promise<{ user: { id: string; email: string; role: string } }>
    logout: () => Promise<void>
    getPopupData: () => Promise<{ message: string; duration: number }>
    minimizePopup: () => void
    countdownDone: () => void
  }
}
```

---

## 11. Build y distribución

Sin cambios respecto al SPEC.md: `electron-builder.yml` (NSIS, `perMachine: false`,
sin acceso admin), scripts `dev`/`build`/`dist`. Auto-update con `electron-updater`
queda como v2, igual que en el SPEC original.

---

## 12. Estructura de archivos

Igual a la propuesta en el SPEC.md (`src/main/{app,timers,api-client,store,preload}.ts`,
`src/renderer/windows/{Login,Popup}`), sin cambios estructurales — solo cambia el
contenido interno de `api-client.ts`, `store.ts` y `Login.tsx` según lo descrito
arriba.

---

## 13. Fases de implementación

1. **Scaffolding** — Vite + Electron + TS, ESLint/Prettier, estructura de carpetas.
2. **Core main process** — `store.ts` (schema real), `api-client.ts` (llamadas +
   interceptor 401), canales IPC base.
3. **Auth flow** — Login Window (1 campo email, tokens de diseño del wireframe),
   `register-device`, persistencia, autostart.
4. **Tray + timers** — Tray menu (estados online/offline), `startPopupTimer`,
   `startSyncTimer` con refresh proactivo + heartbeat.
5. **Popup Window** — UI countdown, `reminder-logs`, minimizar/cerrar.
6. **Logout y sesión** — `auth:logout`, limpieza de store, manejo de 401 en cascada.
7. **Build y empaquetado** — `electron-builder.yml`, iconos (`icon.ico`,
   `tray-icon.png` — pendientes de exportar desde diseño).
8. *(v2, opcional)* Auto-update con `electron-updater`.

---

## 14. Abierto / pendiente de confirmar

- Riesgo de auto-creación de usuarios por email sin validación de dominio (§4) —
  a confirmar con backend.
- Tipografía final de producción (el wireframe usa fuentes de boceto).
- Assets de íconos (`icon.ico` 256×256, `tray-icon.png` 32×32) no están en el
  proyecto de diseño — hay que exportarlos o pedirlos.
- Confirmar `role` del usuario (`user.role` en la respuesta) — no se usa en este
  plan; si en el futuro hay roles con distinto comportamiento en desktop, falta
  definir esa lógica.

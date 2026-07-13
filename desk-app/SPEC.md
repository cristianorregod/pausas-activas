# Desktop App — Especificación Electron

## Visión general

Aplicación de escritorio Windows que corre silenciosamente en segundo plano y muestra
ventanas emergentes de recordatorio de pausas activas según la configuración definida
por el administrador. El usuario final no gestiona nada: solo ve los popups y los puede
minimizar si lo necesita.

---

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Framework base | Electron 28+ |
| Renderer (UI) | React 18 + TypeScript + Vite |
| Persistencia local | electron-store v10 |
| HTTP | Axios |
| IPC tipado | electron-trpc (o IPC manual con preload) |
| Build / empaquetado | electron-builder |
| Auto-update | electron-updater |
| Linting | ESLint + Prettier |

---

## Arquitectura: procesos de Electron

```
┌──────────────────────────────────────────────────────────────┐
│  MAIN PROCESS (Node.js)                                      │
│                                                              │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────────────┐  │
│  │  app.ts     │  │  timers.ts   │  │  api-client.ts     │  │
│  │  Lifecycle  │  │  Popup timer │  │  Axios + token     │  │
│  │  Tray icon  │  │  Sync timer  │  │  Login, config,    │  │
│  │  Windows    │  │  setInterval │  │  heartbeat, logs   │  │
│  └─────────────┘  └──────────────┘  └────────────────────┘  │
│         │                │                    │              │
│    electron-store    IPC channels         HTTP/HTTPS         │
└──────────────────────────────────────────────────────────────┘
         │
    preload.ts (contextBridge — expone API mínima al renderer)
         │
┌────────────────────────────────────┐
│  RENDERER PROCESS (React)          │
│                                    │
│  ┌─────────────┐  ┌─────────────┐  │
│  │  Login UI   │  │  Popup UI   │  │
│  │  Window     │  │  Window     │  │
│  └─────────────┘  └─────────────┘  │
└────────────────────────────────────┘
```

**Regla de seguridad:** el renderer nunca tiene acceso directo a Node.js ni a Electron.
Toda comunicación pasa por `contextBridge` en el preload script.

---

## Ventanas

### 1. Login Window

Mostrada en el primer arranque o cuando el token expira/es inválido.

```typescript
new BrowserWindow({
  width: 380,
  height: 480,
  resizable: false,
  frame: false,          // Sin barra de título nativa
  transparent: false,
  center: true,
  webPreferences: {
    preload: path.join(__dirname, 'preload.js'),
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true,
  },
})
```

**Contenido (React):**
- Logo / nombre de la empresa
- Campo username
- Campo password
- Botón "Ingresar"
- Mensaje de error inline si credenciales incorrectas

**Flujo al hacer login exitoso:**
1. Renderer llama `window.electronAPI.login(username, password)` via contextBridge.
2. Main process llama `POST /auth/login`.
3. Guarda token y userId en electron-store.
4. Registra dispositivo (`POST /devices/register` con `os.hostname()`).
5. Hace fetch inicial de config (`GET /config`).
6. Cierra Login window.
7. Crea Tray icon.
8. Inicia timers.

---

### 2. Popup Window

La ventana central del producto. Aparece sobre todo lo demás cuando el timer dispara.

```typescript
new BrowserWindow({
  width: 520,
  height: 300,
  resizable: false,
  alwaysOnTop: true,
  frame: false,
  skipTaskbar: false,    // Sí aparece en barra de tareas (para poder minimizar)
  center: true,
  show: false,           // Se muestra con .show() solo cuando está listo
  webPreferences: {
    preload: path.join(__dirname, 'preload.js'),
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true,
  },
})
```

**Behavior:**
- `alwaysOnTop: true` hace que esté sobre cualquier app que esté usando el usuario.
- El usuario puede minimizarla con el botón minimizar del SO o con un botón interno.
- Si la minimiza, el popup desaparece de la vista pero **el timer de cierre sigue corriendo**.
- Al llegar el countdown a 0, se cierra (`win.close()`) independientemente de si está minimizada.
- Después de cerrar, el main process lo destruye (`win.destroy()`) para liberar memoria.

**Contenido (React):**

```
┌────────────────────────────────────────────────────────┐
│                              [—] (minimizar)           │
│                                                        │
│   🧘  Pausa activa                                     │
│                                                        │
│   "¡Es hora de moverse! Haz unos estiramientos        │
│    de cuello y hombros durante 2 minutos."             │
│                                                        │
│                              Cerrando en  [  27  ] s  │
└────────────────────────────────────────────────────────┘
```

- Icono + título "Pausa activa" arriba a la izquierda.
- Mensaje en el centro (tipografía grande, legible).
- Countdown en la esquina inferior derecha, actualizándose cada segundo.
- Botón minimizar (—) arriba a la derecha (personalizado, no el frame del SO).

**IPC para el popup:**

```typescript
// Main → Renderer: abre popup con estos datos
ipcMain.handle('get-popup-data', () => ({
  message: currentMessage,
  duration: config.durationSeconds,
}))

// Renderer → Main: el usuario pidió minimizar
ipcMain.on('popup-minimize', () => {
  popupWindow?.minimize()
})

// Renderer → Main: el countdown llegó a 0
ipcMain.on('popup-countdown-done', () => {
  popupWindow?.close()
})
```

---

### 3. Tray Icon

Icono en la bandeja del sistema (system tray), siempre presente mientras la app corre.

```typescript
const tray = new Tray(path.join(__dirname, 'assets', 'tray-icon.png'))
// Imagen: 16x16 o 32x32 px, formato .ico o .png
tray.setToolTip('Pausas Activas')
tray.setContextMenu(buildContextMenu())
```

**Context menu:**

```
Pausas Activas
─────────────────────
Próxima pausa en: 32 min    ← texto dinámico, no clickeable
─────────────────────
Forzar pausa ahora          ← muestra popup inmediatamente y reinicia timer
─────────────────────
Cerrar sesión
Salir
```

**Notas:**
- "Próxima pausa en: N min" se recalcula cada vez que el usuario abre el context menu
  (`tray.on('right-click', () => tray.setContextMenu(buildContextMenu()))`).
- "Forzar pausa ahora" es útil para que el admin local pruebe la funcionalidad.

---

## Ciclo de vida de la app

### Arranque

```typescript
app.whenReady().then(async () => {
  const token = store.get('auth.token')

  if (!token) {
    createLoginWindow()
    return
  }

  // Validar token intentando hacer fetch de config
  try {
    const config = await fetchConfig(token)
    store.set('config', config)
    initApp(token, config)
  } catch (err) {
    if (isAuthError(err)) {
      store.delete('auth')
      createLoginWindow()
    }
  }
})

function initApp(token: string, config: Config) {
  createTray()
  startPopupTimer(config.frequencyMinutes)
  startSyncTimer()
  registerDevice()
}
```

### Comportamiento de cierre

```typescript
// Evitar que la app se cierre al cerrar ventanas
app.on('window-all-closed', (e) => {
  e.preventDefault()  // La app sigue en el tray
})

// Solo salir con el menú del tray "Salir"
function quitApp() {
  app.quit()
}
```

### Auto-inicio con Windows

```typescript
// Activar al instalar / primer login exitoso
app.setLoginItemSettings({
  openAtLogin: true,
  openAsHidden: true,  // Arranca minimizado al tray, sin ventanas
  name: 'Pausas Activas',
})
```

---

## Timers

### Timer de popup (frecuencia configurable)

```typescript
let popupTimer: NodeJS.Timeout | null = null

function startPopupTimer(frequencyMinutes: number) {
  if (popupTimer) clearInterval(popupTimer)

  const ms = frequencyMinutes * 60 * 1000
  popupTimer = setInterval(showPopup, ms)
}

async function showPopup() {
  const config = store.get('config') as Config
  const messages = config.messages
  const message = messages[Math.floor(Math.random() * messages.length)]

  // Log el recordatorio (fire-and-forget)
  logReminder(message.id).catch(() => {})

  createPopupWindow(message.content, config.durationSeconds)
}
```

### Timer de sync / polling (fijo en 60 min)

```typescript
const SYNC_INTERVAL_MS = 60 * 60 * 1000

function startSyncTimer() {
  setInterval(syncConfig, SYNC_INTERVAL_MS)
}

async function syncConfig() {
  try {
    const token = store.get('auth.token') as string
    const newConfig = await fetchConfig(token)
    const currentFrequency = store.get('config.frequencyMinutes') as number

    // Heartbeat del dispositivo
    await sendHeartbeat(token)

    // Solo reinicia el timer si cambió la frecuencia
    if (newConfig.frequencyMinutes !== currentFrequency) {
      store.set('config', newConfig)
      startPopupTimer(newConfig.frequencyMinutes)
    } else {
      // Actualiza mensajes sin tocar el timer
      store.set('config.messages', newConfig.messages)
      store.set('config.durationSeconds', newConfig.durationSeconds)
    }
  } catch (err) {
    // Red no disponible: continúa con la config guardada localmente
    console.warn('Sync fallido, usando config local:', err)
  }
}
```

**Nota importante:** si no hay conexión a internet, la app **sigue funcionando** con la
última config guardada en `electron-store`. El popup sigue apareciendo. Solo se pierde
la capacidad de detectar cambios de configuración del admin.

---

## Persistencia local (electron-store)

```typescript
import Store from 'electron-store'

interface StoreSchema {
  auth: {
    token: string
    userId: string
    username: string
    expiresAt: string
  }
  device: {
    deviceId: string
    machineName: string
  }
  config: {
    frequencyMinutes: number
    durationSeconds: number
    messages: Array<{ id: string; content: string }>
  }
}

const store = new Store<StoreSchema>({
  name: 'pausas-activas',
  encryptionKey: 'clave-de-encriptacion-derivada-del-machineId',
  // ^ electron-store puede encriptar el JSON en disco
})
```

El store se guarda en:
`C:\Users\<username>\AppData\Roaming\pausas-activas\pausas-activas.json`

---

## Preload script (contextBridge)

El renderer solo puede hacer lo que el preload expone. Nada más.

```typescript
// preload.ts
import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  // Autenticación
  login: (username: string, password: string) =>
    ipcRenderer.invoke('auth:login', { username, password }),

  logout: () =>
    ipcRenderer.invoke('auth:logout'),

  // Popup
  getPopupData: () =>
    ipcRenderer.invoke('get-popup-data'),

  minimizePopup: () =>
    ipcRenderer.send('popup-minimize'),

  countdownDone: () =>
    ipcRenderer.send('popup-countdown-done'),
})
```

En el renderer:

```typescript
// types/electron.d.ts
interface Window {
  electronAPI: {
    login: (u: string, p: string) => Promise<{ token: string; user: User }>
    logout: () => Promise<void>
    getPopupData: () => Promise<{ message: string; duration: number }>
    minimizePopup: () => void
    countdownDone: () => void
  }
}
```

---

## Build y distribución

### electron-builder.yml

```yaml
appId: com.empresa.pausas-activas
productName: Pausas Activas
copyright: "© 2024 Empresa S.A."

directories:
  output: dist-build

files:
  - "dist/**/*"          # Build de Vite/React
  - "src/main/**/*"      # Proceso principal compilado
  - "assets/**/*"        # Iconos, imágenes

win:
  target:
    - target: nsis
      arch: [x64]
  icon: assets/icon.ico

nsis:
  oneClick: false              # Muestra wizard de instalación
  allowToChangeInstallationDirectory: false
  perMachine: false            # Instala por usuario (no requiere admin de Windows)
  createDesktopShortcut: false # No crear acceso directo en escritorio
  createStartMenuShortcut: true
  shortcutName: "Pausas Activas"
  runAfterFinish: true         # Abre la app al terminar de instalar

publish:
  provider: generic
  url: https://updates.empresa.com/pausas-activas/
  # Para auto-update con electron-updater
```

### Scripts npm

```json
{
  "scripts": {
    "dev": "concurrently \"vite\" \"electron .\"",
    "build": "vite build && tsc -p tsconfig.main.json",
    "dist": "npm run build && electron-builder"
  }
}
```

### Proceso de distribución

1. `npm run dist` genera el instalador en `dist-build/Pausas Activas Setup 1.0.0.exe`.
2. El instalador se distribuye a los equipos de la empresa (manualmente, por GPO, o por software de MDM como Intune).
3. El usuario corre el instalador con un solo click (no requiere permisos de administrador de Windows gracias a `perMachine: false`).
4. La app arranca automáticamente y muestra la pantalla de login.

---

## Auto-update (opcional — v2)

Con `electron-updater` la app puede actualizarse sola sin intervención del usuario.

```typescript
import { autoUpdater } from 'electron-updater'

autoUpdater.checkForUpdatesAndNotify()
// Descarga en background y notifica al usuario. Al reiniciar, instala.
```

Requiere un servidor de actualizaciones donde subir los binarios y el archivo `latest.yml`
que genera `electron-builder` automáticamente.

---

## Checklist de seguridad

- [x] `contextIsolation: true` — el renderer no tiene acceso al scope de Electron
- [x] `nodeIntegration: false` — el renderer no puede usar APIs de Node.js
- [x] `sandbox: true` — renderer en sandbox de Chromium
- [x] Toda comunicación renderer ↔ main pasa por `contextBridge` (preload)
- [x] Los canales IPC están listados explícitamente (no se acepta cualquier canal)
- [x] Token guardado con encriptación en electron-store
- [x] No se hace `eval()` de contenido remoto
- [x] `webSecurity: true` (default, no deshabilitar)

---

## Manejo de errores comunes

| Situación | Comportamiento |
|---|---|
| Sin internet al arrancar | Usa config guardada en store. Si no hay config guardada aún, muestra mensaje en tray "Sin conexión — pausas pausadas" |
| Token expirado durante ejecución | La primera vez que `syncConfig` recibe 401, limpia store y abre Login window |
| API no disponible (503, timeout) | Reintento silencioso en próximo ciclo. Sigue mostrando popups con config local |
| El usuario cierra el popup antes del countdown | Se respeta, se reinicia el timer desde ese momento |
| Cambio de frecuencia por el admin | Detectado en el próximo ciclo de sync (máx. 60 min de delay) |

---

## Resumen de archivos por crear

```
electron-app/
├── package.json
├── electron-builder.yml
├── vite.config.ts                  # Config del renderer (React)
├── tsconfig.json                   # Renderer
├── tsconfig.main.json              # Main process
├── assets/
│   ├── icon.ico                    # 256x256 para Windows
│   └── tray-icon.png               # 32x32, preferiblemente fondo transparente
├── src/
│   ├── main/
│   │   ├── app.ts                  # Lifecycle, ventanas, tray
│   │   ├── timers.ts               # startPopupTimer, startSyncTimer
│   │   ├── api-client.ts           # Axios con token, todas las llamadas API
│   │   ├── store.ts                # Instancia de electron-store
│   │   └── preload.ts              # contextBridge
│   └── renderer/
│       ├── index.html
│       ├── main.tsx
│       ├── windows/
│       │   ├── Login/
│       │   │   ├── Login.tsx
│       │   │   └── Login.css
│       │   └── Popup/
│       │       ├── Popup.tsx       # Mensaje + countdown
│       │       └── Popup.css
│       └── types/
│           └── electron.d.ts       # Tipos del contextBridge
```
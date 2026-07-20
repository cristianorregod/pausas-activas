import path from 'node:path'
import { app, BrowserWindow, Tray, Menu, ipcMain, nativeImage } from 'electron'
import { initStore, getStore, clearSession } from './store.js'
import { registerDevice, fetchConfig, logout as apiLogout, isAuthError, setSessionExpiredHandler } from './api-client.js'
import type { ConfigResponse } from './api-client.js'
import {
  scheduleNextPopup,
  stopPopupTimer,
  startSyncTimer,
  stopSyncTimer,
  forcePopupNow,
  getNextPopupAt,
  setShowPopupHandler,
} from './timers.js'

// La app es un popup/tray liviano, no necesita GPU. Desactivarla evita el crash del
// proceso GPU en VDI/RDP/VMs corporativas (y en WSL2 durante desarrollo) — cae a
// software rendering, imperceptible para esta UI.
app.disableHardwareAcceleration()

const isDev = process.env.NODE_ENV === 'development'
const DEV_SERVER_URL = 'http://localhost:5173'

let loginWindow: BrowserWindow | null = null
let popupWindow: BrowserWindow | null = null
let tray: Tray | null = null
type ConfigMessage = ConfigResponse['messages'][number]
let popupData: { message: ConfigMessage; duration: number } | null = null
let sessionActive = false

function loadWindow(win: BrowserWindow, page: 'login' | 'popup'): void {
  if (isDev) {
    win.loadURL(`${DEV_SERVER_URL}/${page}.html`)
  } else {
    win.loadFile(path.join(__dirname, `../dist/${page}.html`))
  }
}

function createLoginWindow(): void {
  if (loginWindow) {
    loginWindow.focus()
    return
  }
  loginWindow = new BrowserWindow({
    width: 380,
    height: 480,
    resizable: false,
    frame: false,
    center: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })
  loadWindow(loginWindow, 'login')
  loginWindow.on('closed', () => {
    loginWindow = null
  })
}

function createPopupWindow(message: ConfigMessage, durationSeconds: number): void {
  popupData = { message, duration: durationSeconds }
  popupWindow?.close()

  popupWindow = new BrowserWindow({
    width: 620,
    height: 420,
    resizable: false,
    alwaysOnTop: true,
    frame: false,
    skipTaskbar: false,
    center: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })
  loadWindow(popupWindow, 'popup')
  popupWindow.once('ready-to-show', () => {
    popupWindow?.show()
  })
  popupWindow.on('closed', () => {
    popupWindow = null
    popupData = null
  })
}

function buildContextMenu(): Menu {
  const nextPopupAt = getNextPopupAt()
  const minutesLeft = nextPopupAt !== null ? Math.max(0, Math.round((nextPopupAt - Date.now()) / 60_000)) : null

  return Menu.buildFromTemplate([
    { label: 'Pausas Activas', enabled: false },
    { type: 'separator' },
    {
      label: minutesLeft !== null ? `Próxima pausa en: ${minutesLeft} min` : 'Sin pausas configuradas',
      enabled: false,
    },
    { type: 'separator' },
    { label: 'Forzar pausa ahora', click: () => forcePopupNow() },
    { type: 'separator' },
    { label: 'Cerrar sesión', click: () => void handleLogout() },
    { label: 'Salir', click: () => app.quit() },
  ])
}

function createTray(): void {
  const icon = nativeImage.createFromPath(path.join(app.getAppPath(), 'assets/icon_tray.png'))
  tray = new Tray(icon)
  tray.setToolTip('Pausas Activas')
  tray.setContextMenu(buildContextMenu())
  tray.on('right-click', () => {
    tray?.setContextMenu(buildContextMenu())
  })
}

function teardownSession(): void {
  sessionActive = false
  stopPopupTimer()
  stopSyncTimer()
  tray?.destroy()
  tray = null
  popupWindow?.close()
}

async function handleLogout(): Promise<void> {
  try {
    await apiLogout()
  } catch (err) {
    console.warn('Logout remoto falló, se limpia la sesión local igual:', err)
  } finally {
    teardownSession()
    clearSession()
    createLoginWindow()
  }
}

function handleSessionExpired(): void {
  if (!sessionActive) return
  teardownSession()
  createLoginWindow()
}

async function initApp(): Promise<void> {
  sessionActive = true
  createTray()

  const config = getStore().get('config')
  if (config) {
    scheduleNextPopup(config.schedule.times ?? [])
  }
  startSyncTimer()

  app.setLoginItemSettings({ openAtLogin: true, openAsHidden: true, name: 'Pausas Activas' })
}

setShowPopupHandler((message, duration) => createPopupWindow(message, duration))
setSessionExpiredHandler(handleSessionExpired)

ipcMain.handle('auth:login', async (_event, { email }: { email: string }) => {
  const response = await registerDevice(email)

  getStore().set('auth', {
    accessToken: response.accessToken,
    accessTokenExpiresAt: response.accessTokenExpiresAt,
    refreshToken: response.refreshToken,
    refreshTokenExpiresAt: response.refreshTokenExpiresAt,
  })
  getStore().set('user', response.user)
  getStore().set('device', response.device)

  try {
    const config = await fetchConfig()
    getStore().set('config', config)
  } catch (err) {
    console.warn('No se pudo obtener la config inicial (¿sin schedule activo?):', err)
  }

  loginWindow?.close()
  await initApp()

  return { user: response.user }
})

ipcMain.handle('auth:logout', () => handleLogout())

ipcMain.handle('get-popup-data', () => popupData)

ipcMain.on('popup-minimize', () => {
  popupWindow?.minimize()
})

ipcMain.on('popup-countdown-done', () => {
  popupWindow?.close()
})

// 'window-all-closed' no es cancelable: si no llamamos app.quit() acá, el proceso
// sigue vivo con la app en el tray. No hace falta (ni existe) un preventDefault().
app.on('window-all-closed', () => {})

app.whenReady().then(async () => {
  await initStore()
  const auth = getStore().get('auth')

  if (!auth) {
    createLoginWindow()
    return
  }

  try {
    const config = await fetchConfig()
    getStore().set('config', config)
    await initApp()
  } catch (err) {
    if (isAuthError(err)) {
      clearSession()
      createLoginWindow()
    } else {
      // Sin conexión, API caída o sin schedule activo: seguimos con la config guardada localmente.
      await initApp()
    }
  }
})

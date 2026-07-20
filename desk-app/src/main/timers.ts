import { app } from 'electron'
import { getStore } from './store.js'
import { fetchConfig, sendHeartbeat, logReminder, refreshAccessToken } from './api-client.js'
import type { ConfigResponse } from './api-client.js'

const SYNC_INTERVAL_MS = 60 * 60 * 1000
const REFRESH_SAFETY_MARGIN_MS = 2 * 60 * 60 * 1000

let popupTimer: ReturnType<typeof setTimeout> | null = null
let syncTimer: ReturnType<typeof setInterval> | null = null
let nextPopupAt: number | null = null

type ConfigMessage = ConfigResponse['messages'][number]
type ShowPopupFn = (message: ConfigMessage, durationSeconds: number) => void
let showPopupImpl: ShowPopupFn | null = null

export function setShowPopupHandler(fn: ShowPopupFn): void {
  showPopupImpl = fn
}

export function getNextPopupAt(): number | null {
  return nextPopupAt
}

function toTodayDate(hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number)
  const d = new Date()
  d.setHours(h, m, 0, 0)
  return d
}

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

// Con horarios fijos no hay "cada N minutos" que reiniciar con setInterval: se
// calcula el próximo horario y se reprograma con setTimeout cada vez que dispara.
export function scheduleNextPopup(times: string[]): void {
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

export function stopPopupTimer(): void {
  if (popupTimer) clearTimeout(popupTimer)
  popupTimer = null
  nextPopupAt = null
}

export function showPopup(): void {
  const config = getStore().get('config')
  if (!config || config.messages.length === 0) return

  const message = config.messages[Math.floor(Math.random() * config.messages.length)]
  const device = getStore().get('device')
  if (device) {
    logReminder(device.id, message.id, new Date().toISOString()).catch((err) => {
      console.warn('No se pudo registrar el reminder-log:', err)
    })
  }
  showPopupImpl?.(message, config.schedule.durationSeconds)
}

// Horarios fijos no son relativos a "ahora": forzar una pausa extra no reinicia ni
// mueve el próximo horario programado, solo dispara una pausa fuera de agenda.
export function forcePopupNow(): void {
  showPopup()
}

export function startSyncTimer(): void {
  if (syncTimer) clearInterval(syncTimer)
  syncTimer = setInterval(syncConfig, SYNC_INTERVAL_MS)
}

export function stopSyncTimer(): void {
  if (syncTimer) clearInterval(syncTimer)
  syncTimer = null
}

function sameTimes(a: string[], b: string[]): boolean {
  return JSON.stringify([...a].sort()) === JSON.stringify([...b].sort())
}

export async function syncConfig(): Promise<void> {
  try {
    const auth = getStore().get('auth')
    const device = getStore().get('device')
    if (!auth || !device) return

    if (new Date(auth.accessTokenExpiresAt).getTime() - Date.now() < REFRESH_SAFETY_MARGIN_MS) {
      await refreshAccessToken()
    }

    await sendHeartbeat(device.id, app.getVersion())

    const currentTimes = getStore().get('config')?.schedule.times ?? []
    const newConfig = await fetchConfig()
    getStore().set('config', newConfig)

    if (!sameTimes(newConfig.schedule.times, currentTimes)) {
      scheduleNextPopup(newConfig.schedule.times)
    }
  } catch (err) {
    // Sin conexión, API caída o sin schedule activo (404): seguimos con la config local.
    console.warn('Sync fallido, usando config local:', err)
  }
}

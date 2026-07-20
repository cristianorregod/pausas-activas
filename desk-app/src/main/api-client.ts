import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'
import { hostname } from 'node:os'
import { app } from 'electron'
import { getStore, clearSession } from './store.js'

const BASE_URL = process.env.PAUSAS_API_URL ?? 'http://localhost:3000/v1'

export interface AuthResponse {
  accessToken: string
  accessTokenExpiresAt: string
  refreshToken: string
  refreshTokenExpiresAt: string
  user: { id: string; email: string; role: string }
  device: { id: string; machineName: string; appVersion: string; lastSeen: string }
}

export interface RefreshResponse {
  accessToken: string
  accessTokenExpiresAt: string
  refreshToken: string
  refreshTokenExpiresAt: string
}

export interface ConfigResponse {
  schedule: { id: string; times: string[]; durationSeconds: number; label: string }
  messages: Array<{ id: string | null; title: string; content: string; exercises: string[] }>
}

export interface HeartbeatResponse {
  id: string
  userId: string
  machineName: string
  appVersion: string
  ipAddress: string | null
  lastSeen: string
  createdAt: string
  updatedAt: string
}

export function isAuthError(err: unknown): boolean {
  return axios.isAxiosError(err) && err.response?.status === 401
}

let onSessionExpired: (() => void) | null = null
export function setSessionExpiredHandler(handler: () => void): void {
  onSessionExpired = handler
}

// Log completo de requests/responses en consola — solo en dev, nunca en build de producción
// (los payloads incluyen accessToken/refreshToken, no es algo para loguear siempre).
const DEBUG_API = process.env.NODE_ENV === 'development'

const client: AxiosInstance = axios.create({ baseURL: BASE_URL, timeout: 10_000 })

client.interceptors.request.use((config) => {
  if (config.url !== '/auth/register-device' && config.url !== '/auth/refresh') {
    const auth = getStore().get('auth')
    if (auth?.accessToken) {
      config.headers.set('Authorization', `Bearer ${auth.accessToken}`)
    }
  }
  if (DEBUG_API) {
    console.log(`[api] → ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`, config.data ?? '')
  }
  return config
})

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean }

let refreshPromise: Promise<void> | null = null

client.interceptors.response.use(
  (response) => {
    if (DEBUG_API) {
      console.log(`[api] ← ${response.status} ${response.config.url}`, response.data)
    }
    return response
  },
  async (error: AxiosError) => {
    if (DEBUG_API) {
      if (error.response) {
        console.error(
          `[api] ← ${error.response.status} ${error.config?.url}`,
          error.response.data,
        )
      } else {
        console.error(`[api] ✕ ${error.config?.url} — sin respuesta:`, error.message)
      }
    }

    const original = error.config as RetriableConfig | undefined
    if (error.response?.status !== 401 || !original || original._retried) {
      return Promise.reject(error)
    }
    original._retried = true

    try {
      refreshPromise ??= refreshAccessToken().finally(() => {
        refreshPromise = null
      })
      await refreshPromise
      return client(original)
    } catch (refreshError) {
      clearSession()
      onSessionExpired?.()
      return Promise.reject(refreshError)
    }
  },
)

export async function registerDevice(email: string): Promise<AuthResponse> {
  const { data } = await client.post('/auth/register-device', {
    email,
    machineName: hostname(),
    appVersion: app.getVersion(),
  })
  return data.data
}

export async function refreshAccessToken(): Promise<void> {
  const auth = getStore().get('auth')
  if (!auth?.refreshToken) throw new Error('No hay refresh token guardado')
  const { data } = await client.post('/auth/refresh', { refreshToken: auth.refreshToken })
  const rotated: RefreshResponse = data.data
  getStore().set('auth', { ...auth, ...rotated })
}

export async function logout(): Promise<void> {
  await client.post('/auth/logout')
}

export async function fetchConfig(): Promise<ConfigResponse> {
  const { data } = await client.get('/config')
  return data.data
}

export async function sendHeartbeat(deviceId: string, appVersion: string): Promise<HeartbeatResponse> {
  const { data } = await client.patch('/devices/heartbeat', { deviceId, appVersion })
  return data.data
}

export async function logReminder(
  deviceId: string,
  messageId: string | null,
  shownAt: string,
): Promise<void> {
  await client.post('/reminder-logs', { deviceId, messageId, shownAt })
}

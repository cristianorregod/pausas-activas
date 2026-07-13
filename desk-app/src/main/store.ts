import { createHash } from 'node:crypto'
import { hostname } from 'node:os'
import type ElectronStoreType from 'electron-store'

export interface StoreSchema {
  auth?: {
    accessToken: string
    accessTokenExpiresAt: string
    refreshToken: string
    refreshTokenExpiresAt: string
  }
  user?: {
    id: string
    email: string
    role: string
  }
  device?: {
    id: string
    machineName: string
    appVersion: string
    lastSeen: string
  }
  config?: {
    schedule: {
      id: string
      times: string[]
      durationSeconds: number
      label: string
    }
    messages: Array<{ id: string | null; content: string }>
  }
}

let store: ElectronStoreType<StoreSchema> | undefined

// electron-store v10 ships as an ESM-only package; this main process compiles to
// CommonJS. A dynamic import() is the interop path Node/TS (NodeNext) preserve
// natively even from a CJS module, so it must be awaited once before app.whenReady()
// finishes — every other call site uses the sync getStore() below.
export async function initStore(): Promise<void> {
  const { default: ElectronStore } = await import('electron-store')
  const encryptionKey = createHash('sha256').update(hostname()).digest('hex').slice(0, 32)
  store = new ElectronStore<StoreSchema>({ name: 'pausas-activas', encryptionKey })
}

export function getStore(): ElectronStoreType<StoreSchema> {
  if (!store) throw new Error('Store no inicializado — llamá a initStore() primero')
  return store
}

export function clearSession(): void {
  const s = getStore()
  s.delete('auth')
  s.delete('user')
  s.delete('device')
  s.delete('config')
}

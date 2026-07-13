import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AuthSession, RefreshResult, Role } from '@/types/api'

interface AuthUser {
  id: string
  username: string
  email: string
  role: Role
}

interface AuthState {
  accessToken: string | null
  refreshToken: string | null
  accessTokenExpiresAt: string | null
  user: AuthUser | null
  login: (session: AuthSession) => void
  setRefreshedSession: (result: RefreshResult) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      accessTokenExpiresAt: null,
      user: null,
      login: (session) =>
        set({
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
          accessTokenExpiresAt: session.accessTokenExpiresAt,
          user: session.user,
        }),
      setRefreshedSession: (result) =>
        set({
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
          accessTokenExpiresAt: result.accessTokenExpiresAt,
        }),
      logout: () =>
        set({
          accessToken: null,
          refreshToken: null,
          accessTokenExpiresAt: null,
          user: null,
        }),
    }),
    {
      name: 'pausas-activas-auth',
    }
  )
)

export const authStore = {
  getState: useAuthStore.getState,
  setState: useAuthStore.setState,
}

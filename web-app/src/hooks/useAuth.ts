import { useEffect } from 'react'
import { useMutation } from '@tanstack/react-query'
import * as authApi from '@/api/auth'
import { refreshAccessToken } from '@/api/client'
import { useAuthStore } from '@/store/authStore'
import { showErrorToast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'

const REFRESH_MARGIN_MS = 5 * 60 * 1000

export function useAuth() {
  const user = useAuthStore((state) => state.user)
  const isAuthenticated = Boolean(user)
  return { user, isAuthenticated }
}

export function useLogin() {
  const login = useAuthStore((state) => state.login)
  return useMutation({
    mutationFn: authApi.login,
    onSuccess: (session) => login(session),
  })
}

export function useLogout() {
  const logout = useAuthStore((state) => state.logout)
  return useMutation({
    mutationFn: authApi.logout,
    onSettled: () => logout(),
  })
}

export function useProactiveRefresh() {
  const accessTokenExpiresAt = useAuthStore((state) => state.accessTokenExpiresAt)
  const isAuthenticated = Boolean(useAuthStore((state) => state.user))

  useEffect(() => {
    if (!isAuthenticated || !accessTokenExpiresAt) return

    const msUntilRefresh = new Date(accessTokenExpiresAt).getTime() - Date.now() - REFRESH_MARGIN_MS
    const timeout = setTimeout(
      () => {
        refreshAccessToken().catch((error) => showErrorToast(getApiErrorMessage(error)))
      },
      Math.max(msUntilRefresh, 0)
    )

    return () => clearTimeout(timeout)
  }, [isAuthenticated, accessTokenExpiresAt])
}

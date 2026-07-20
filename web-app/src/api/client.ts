import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { authStore } from '@/store/authStore'
import type { ApiSuccess, RefreshResult } from '@/types/api'

const API_URL = import.meta.env.VITE_API_URL as string
//const API_URL = window.location.origin + '/v1'

export const client = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
})

client.interceptors.request.use((config) => {
  const token = authStore.getState().accessToken
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let refreshPromise: Promise<string> | null = null

export function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}

function performRefresh(): Promise<string> {
  const refreshToken = authStore.getState().refreshToken
  if (!refreshToken) {
    return Promise.reject(new Error('No refresh token available'))
  }

  return axios
    .post<ApiSuccess<RefreshResult>>(
      `${API_URL}/auth/refresh`,
      { refreshToken }
    )
    .then((res) => {
      const result = res.data.data
      authStore.getState().setRefreshedSession(result)
      return result.accessToken
    })
}

client.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retried?: boolean })
      | undefined

    if (error.response?.status !== 401 || !originalRequest || originalRequest._retried) {
      if (error.response?.status === 401) {
        authStore.getState().logout()
        window.location.replace('/login?reason=expired')
      }
      return Promise.reject(error)
    }

    originalRequest._retried = true

    try {
      const accessToken = await refreshAccessToken()
      originalRequest.headers.Authorization = `Bearer ${accessToken}`
      return client(originalRequest)
    } catch {
      authStore.getState().logout()
      window.location.replace('/login?reason=expired')
      return Promise.reject(error)
    }
  }
)

import { client } from './client'
import type { ApiSuccess, AuthSession } from '@/types/api'

export interface LoginPayload {
  email: string
  password: string
}

export function login(payload: LoginPayload) {
  return client
    .post<ApiSuccess<AuthSession>>('/auth/login', payload)
    .then((res) => res.data.data)
}

export function logout() {
  return client.post('/auth/logout')
}

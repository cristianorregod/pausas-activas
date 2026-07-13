import { client } from './client'
import type { ApiSuccess, Role, User } from '@/types/api'

export interface UserListParams {
  page?: number
  limit?: number
}

export interface CreateUserBody {
  username: string
  email: string
  password: string
  role: Role
}

export interface UpdateUserBody {
  username?: string
  role?: Role
  isActive?: boolean
}

export function listUsers(params: UserListParams = {}) {
  return client
    .get<ApiSuccess<User[]>>('/admin/users', { params })
    .then((res) => res.data)
}

export function createUser(body: CreateUserBody) {
  return client
    .post<ApiSuccess<User>>('/admin/users', body)
    .then((res) => res.data.data)
}

export function updateUser(id: string, body: UpdateUserBody) {
  return client
    .patch<ApiSuccess<User>>(`/admin/users/${id}`, body)
    .then((res) => res.data.data)
}

export function deleteUser(id: string) {
  return client.delete(`/admin/users/${id}`)
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as usersApi from '@/api/users'
import type { CreateUserBody, UpdateUserBody } from '@/api/users'
import { showSuccessToast, showErrorToast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'

export const userKeys = {
  all: ['users'] as const,
}

export function useUsers() {
  return useQuery({
    queryKey: userKeys.all,
    queryFn: () => usersApi.listUsers({ limit: 100 }),
    staleTime: 1000 * 30,
  })
}

export function useCreateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateUserBody) => usersApi.createUser(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: userKeys.all })
      showSuccessToast('Usuario creado correctamente')
    },
    onError: (error) => showErrorToast(getApiErrorMessage(error)),
  })
}

export function useUpdateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateUserBody }) =>
      usersApi.updateUser(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: userKeys.all })
      showSuccessToast('Usuario actualizado correctamente')
    },
    onError: (error) => showErrorToast(getApiErrorMessage(error)),
  })
}

export function useDeleteUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => usersApi.deleteUser(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: userKeys.all })
      showSuccessToast('Usuario desactivado correctamente')
    },
    onError: (error) => showErrorToast(getApiErrorMessage(error)),
  })
}

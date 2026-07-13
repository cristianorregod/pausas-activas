import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as messagesApi from '@/api/messages'
import type { CreateMessageBody, UpdateMessageBody } from '@/api/messages'
import { showSuccessToast, showErrorToast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'

export const messageKeys = {
  all: ['messages'] as const,
}

export function useMessages() {
  return useQuery({
    queryKey: messageKeys.all,
    queryFn: () => messagesApi.listMessages({ limit: 100 }),
    staleTime: 1000 * 30,
  })
}

export function useCreateMessage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateMessageBody) => messagesApi.createMessage(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: messageKeys.all })
      showSuccessToast('Mensaje creado correctamente')
    },
    onError: (error) => showErrorToast(getApiErrorMessage(error)),
  })
}

export function useUpdateMessage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateMessageBody }) =>
      messagesApi.updateMessage(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: messageKeys.all })
      showSuccessToast('Mensaje actualizado correctamente')
    },
    onError: (error) => showErrorToast(getApiErrorMessage(error)),
  })
}

export function useDeleteMessage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => messagesApi.deleteMessage(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: messageKeys.all })
      showSuccessToast('Mensaje eliminado correctamente')
    },
    onError: (error) => showErrorToast(getApiErrorMessage(error)),
  })
}

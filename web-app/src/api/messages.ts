import { client } from './client'
import type { ApiSuccess, Message } from '@/types/api'

export interface MessageListParams {
  page?: number
  limit?: number
  isActive?: boolean
}

export interface CreateMessageBody {
  title: string
  content: string
  exercises: string[]
  isActive?: boolean
}

export interface UpdateMessageBody {
  title?: string
  content?: string
  exercises?: string[]
  isActive?: boolean
}

export function listMessages(params: MessageListParams = {}) {
  return client
    .get<ApiSuccess<Message[]>>('/admin/messages', { params })
    .then((res) => res.data)
}

export function createMessage(body: CreateMessageBody) {
  return client
    .post<ApiSuccess<Message>>('/admin/messages', body)
    .then((res) => res.data.data)
}

export function updateMessage(id: string, body: UpdateMessageBody) {
  return client
    .patch<ApiSuccess<Message>>(`/admin/messages/${id}`, body)
    .then((res) => res.data.data)
}

export function deleteMessage(id: string) {
  return client.delete(`/admin/messages/${id}`)
}

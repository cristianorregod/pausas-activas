import { client } from './client'
import type { ActivateScheduleResult, ApiSuccess, Schedule } from '@/types/api'

export interface ScheduleListParams {
  page?: number
  limit?: number
}

export interface ScheduleBody {
  label: string
  times: string[]
  durationSeconds: number
}

export function listSchedules(params: ScheduleListParams = {}) {
  return client
    .get<ApiSuccess<Schedule[]>>('/admin/schedules', { params })
    .then((res) => res.data)
}

export function createSchedule(body: ScheduleBody) {
  return client
    .post<ApiSuccess<Schedule>>('/admin/schedules', body)
    .then((res) => res.data.data)
}

export function updateSchedule(id: string, body: Partial<ScheduleBody>) {
  return client
    .patch<ApiSuccess<Schedule>>(`/admin/schedules/${id}`, body)
    .then((res) => res.data.data)
}

export function activateSchedule(id: string) {
  return client
    .post<ApiSuccess<ActivateScheduleResult>>(`/admin/schedules/${id}/activate`)
    .then((res) => res.data.data)
}

export function deleteSchedule(id: string) {
  return client.delete(`/admin/schedules/${id}`)
}

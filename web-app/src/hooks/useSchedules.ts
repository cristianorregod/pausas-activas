import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as schedulesApi from '@/api/schedules'
import type { ScheduleBody } from '@/api/schedules'
import { showSuccessToast, showErrorToast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'

export const scheduleKeys = {
  all: ['schedules'] as const,
}

export function useSchedules() {
  return useQuery({
    queryKey: scheduleKeys.all,
    queryFn: () => schedulesApi.listSchedules({ limit: 100 }),
    staleTime: 1000 * 30,
  })
}

export function useCreateSchedule() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: ScheduleBody) => schedulesApi.createSchedule(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: scheduleKeys.all })
      showSuccessToast('Configuración creada correctamente')
    },
    onError: (error) => showErrorToast(getApiErrorMessage(error)),
  })
}

export function useUpdateSchedule() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<ScheduleBody> }) =>
      schedulesApi.updateSchedule(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: scheduleKeys.all })
      showSuccessToast('Configuración actualizada correctamente')
    },
    onError: (error) => showErrorToast(getApiErrorMessage(error)),
  })
}

export function useActivateSchedule() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => schedulesApi.activateSchedule(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: scheduleKeys.all })
      showSuccessToast('Schedule activado correctamente')
    },
    onError: (error) => showErrorToast(getApiErrorMessage(error)),
  })
}

export function useDeleteSchedule() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => schedulesApi.deleteSchedule(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: scheduleKeys.all })
      showSuccessToast('Configuración eliminada correctamente')
    },
    onError: (error) => showErrorToast(getApiErrorMessage(error)),
  })
}

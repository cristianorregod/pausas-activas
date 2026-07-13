import { isAxiosError } from 'axios'
import type { ApiErrorBody } from '@/types/api'

export function getApiErrorMessage(error: unknown): string {
  if (isAxiosError<ApiErrorBody>(error) && error.response?.data?.error?.message) {
    return error.response.data.error.message
  }
  return 'Ocurrió un error inesperado. Intenta nuevamente.'
}

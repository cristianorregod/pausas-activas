import { client } from './client'
import type { ApiSuccess, ReminderReport } from '@/types/api'

export interface ReportListParams {
  page?: number
  limit?: number
  from?: string
  to?: string
  deviceId?: string
  userId?: string
}

export function listReminderReports(params: ReportListParams = {}) {
  return client
    .get<ApiSuccess<ReminderReport[]>>('/admin/reports/reminders', { params })
    .then((res) => res.data)
}

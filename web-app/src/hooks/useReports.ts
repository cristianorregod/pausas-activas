import { useQuery } from '@tanstack/react-query'
import * as reportsApi from '@/api/reports'
import type { ReportListParams } from '@/api/reports'

export const reportKeys = {
  all: ['reports', 'reminders'] as const,
  list: (params: ReportListParams) => [...reportKeys.all, params] as const,
}

export function useReminderReports(params: ReportListParams = {}) {
  return useQuery({
    queryKey: reportKeys.list(params),
    queryFn: () => reportsApi.listReminderReports({ limit: 100, ...params }),
    staleTime: 1000 * 30,
  })
}

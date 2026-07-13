import { useQuery } from '@tanstack/react-query'
import * as devicesApi from '@/api/devices'
import type { DeviceListParams } from '@/api/devices'

export const deviceKeys = {
  all: ['devices'] as const,
  list: (params: DeviceListParams) => [...deviceKeys.all, params] as const,
}

export function useDevices(params: DeviceListParams = {}) {
  return useQuery({
    queryKey: deviceKeys.list(params),
    queryFn: () => devicesApi.listDevices({ limit: 100, ...params }),
    staleTime: 1000 * 30,
  })
}

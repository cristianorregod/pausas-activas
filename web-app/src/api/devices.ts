import { client } from './client'
import type { ApiSuccess, Device } from '@/types/api'

export interface DeviceListParams {
  page?: number
  limit?: number
  status?: 'active' | 'inactive'
  userId?: string
}

export function listDevices(params: DeviceListParams = {}) {
  return client
    .get<ApiSuccess<Device[]>>('/admin/devices', { params })
    .then((res) => res.data)
}

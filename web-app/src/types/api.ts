export interface ApiMeta {
  timestamp: string
  pagination?: {
    page: number
    limit: number
    total: number
  }
  summary?: {
    totalReminders: number
    uniqueDevices: number
    periodFrom: string
    periodTo: string
  }
}

export interface ApiSuccess<T> {
  data: T
  meta: ApiMeta
}

export interface ApiErrorBody {
  error: {
    code: string
    message: string
    details?: unknown
  }
}

export type Role = 'admin' | 'user'

export interface UserRef {
  id: string
  username: string
  email?: string
}

export interface Schedule {
  id: string
  label: string
  times: string[]
  durationSeconds: number
  isActive: boolean
  createdBy: UserRef
  createdAt: string
  updatedAt: string
}

export interface ActivateScheduleResult {
  activated: Schedule
  deactivated: Schedule | null
}

export interface Message {
  id: string
  title: string
  content: string
  exercises: string[]
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface User {
  id: string
  username: string
  email: string
  role: Role
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type DeviceStatus = 'active' | 'recent' | 'inactive'

export interface Device {
  id: string
  machineName: string
  ipAddress: string
  appVersion: string
  lastSeen: string
  status: 'active' | 'inactive'
  user: UserRef
  createdAt: string
}

export interface ReminderReport {
  id: string
  shownAt: string
  message: {
    id: string
    content: string
  }
  device: {
    id: string
    machineName: string
  }
  user: {
    id: string
    username: string
  }
}

export interface AuthSession {
  accessToken: string
  accessTokenExpiresAt: string
  refreshToken: string
  refreshTokenExpiresAt: string
  user: {
    id: string
    username: string
    email: string
    role: Role
  }
}

export interface RefreshResult {
  accessToken: string
  accessTokenExpiresAt: string
  refreshToken: string
  refreshTokenExpiresAt: string
}

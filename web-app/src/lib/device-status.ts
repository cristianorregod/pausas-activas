export type DeviceStatusTier = 'active' | 'recent' | 'inactive'

const TWO_HOURS_MS = 2 * 60 * 60 * 1000
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000

export function getDeviceStatusTier(lastSeen: string): DeviceStatusTier {
  const ageMs = Date.now() - new Date(lastSeen).getTime()
  if (ageMs < TWO_HOURS_MS) return 'active'
  if (ageMs < TWENTY_FOUR_HOURS_MS) return 'recent'
  return 'inactive'
}

export const deviceStatusMeta: Record<
  DeviceStatusTier,
  { label: string; dotClassName: string }
> = {
  active: { label: 'Activo', dotClassName: 'bg-success' },
  recent: { label: 'Inactivo reciente', dotClassName: 'bg-warning' },
  inactive: { label: 'Inactivo', dotClassName: 'bg-destructive' },
}

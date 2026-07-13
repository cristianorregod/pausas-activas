import { useMemo, useState } from 'react'
import { useDevices } from '@/hooks/useDevices'
import { useUsers } from '@/hooks/useUsers'
import { getDeviceStatusTier, deviceStatusMeta, type DeviceStatusTier } from '@/lib/device-status'
import { formatRelativeTime } from '@/lib/format'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

type StatusFilter = 'all' | DeviceStatusTier

export default function Devices() {
  const devicesQuery = useDevices({})
  const usersQuery = useUsers()

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [userFilter, setUserFilter] = useState<string>('all')
  const [search, setSearch] = useState('')

  const devices = useMemo(() => devicesQuery.data?.data ?? [], [devicesQuery.data])
  const users = usersQuery.data?.data ?? []

  const filteredDevices = useMemo(() => {
    return devices.filter((device) => {
      const tier = getDeviceStatusTier(device.lastSeen)
      if (statusFilter !== 'all' && tier !== statusFilter) return false
      if (userFilter !== 'all' && device.user.id !== userFilter) return false
      if (search.trim() && !device.machineName.toLowerCase().includes(search.trim().toLowerCase())) {
        return false
      }
      return true
    })
  }, [devices, statusFilter, userFilter, search])

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Select value={statusFilter} onValueChange={(v: StatusFilter) => setStatusFilter(v)}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los estados</SelectItem>
            <SelectItem value="active">Activo</SelectItem>
            <SelectItem value="recent">Inactivo reciente</SelectItem>
            <SelectItem value="inactive">Inactivo</SelectItem>
          </SelectContent>
        </Select>

        <Select value={userFilter} onValueChange={setUserFilter}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Todos los usuarios" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los usuarios</SelectItem>
            {users.map((user) => (
              <SelectItem key={user.id} value={user.id}>
                {user.username}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          placeholder="Buscar por nombre de equipo"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-[280px]"
        />
      </div>

      <div className="rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Equipo</TableHead>
              <TableHead>Usuario</TableHead>
              <TableHead>Último contacto</TableHead>
              <TableHead>Versión</TableHead>
              <TableHead>IP</TableHead>
              <TableHead>Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredDevices.map((device) => {
              const tier = getDeviceStatusTier(device.lastSeen)
              const meta = deviceStatusMeta[tier]
              return (
                <TableRow key={device.id}>
                  <TableCell className="font-semibold text-foreground">
                    {device.machineName}
                  </TableCell>
                  <TableCell>{device.user.username}</TableCell>
                  <TableCell>{formatRelativeTime(device.lastSeen)}</TableCell>
                  <TableCell>{device.appVersion}</TableCell>
                  <TableCell className="text-muted-foreground">{device.ipAddress}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${meta.dotClassName}`} />
                      <span>{meta.label}</span>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

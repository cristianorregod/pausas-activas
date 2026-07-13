import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSchedules, useActivateSchedule } from '@/hooks/useSchedules'
import { useMessages } from '@/hooks/useMessages'
import { useDevices } from '@/hooks/useDevices'
import { getDeviceStatusTier } from '@/lib/device-status'
import { formatRelativeTime } from '@/lib/format'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

const MIN_ACTIVE_MESSAGES = 3

export default function Dashboard() {
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false)
  const schedulesQuery = useSchedules()
  const messagesQuery = useMessages()
  const activeDevicesQuery = useDevices({ status: 'active' })
  const allDevicesQuery = useDevices({})
  const activateSchedule = useActivateSchedule()

  const schedules = schedulesQuery.data?.data ?? []
  const messages = messagesQuery.data?.data ?? []
  const devices = useMemo(() => allDevicesQuery.data?.data ?? [], [allDevicesQuery.data])

  const activeSchedule = schedules.find((s) => s.isActive)
  const inactiveSchedules = schedules.filter((s) => !s.isActive)
  const activeMessageCount = messages.filter((m) => m.isActive).length

  const activeDevicesCount = activeDevicesQuery.data?.meta.pagination?.total ?? 0
  const stalledDevices = useMemo(
    () => devices.filter((d) => getDeviceStatusTier(d.lastSeen) === 'inactive'),
    [devices]
  )
  const recentDevices = useMemo(
    () =>
      [...devices]
        .sort((a, b) => new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime())
        .slice(0, 8),
    [devices]
  )

  const today = new Date().toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  return (
    <div>
      <div className="mb-7 flex items-baseline justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-foreground">
            Bienvenido, admin
          </h1>
          <div className="mt-1 text-sm text-muted-foreground">Hoy: {today}</div>
        </div>
        <Button onClick={() => setScheduleDialogOpen(true)}>Cambiar schedule</Button>
      </div>

      <div className="mb-8 grid grid-cols-4 gap-5">
        <StatCard
          label="DISPOSITIVOS ACTIVOS"
          value={String(activeDevicesCount)}
          sub="last_seen < 2 horas"
          dotClassName="bg-success"
        />
        <StatCard
          label="CONFIG ACTIVA"
          value={activeSchedule ? `${activeSchedule.times.length} horarios/día` : '—'}
          sub={activeSchedule?.label ?? 'Sin configuración activa'}
          dotClassName="bg-primary"
        />
        <StatCard
          label="MENSAJES EN POOL"
          value={String(activeMessageCount)}
          sub={`${messages.length - activeMessageCount} inactivos`}
          dotClassName="bg-[#2BB3AC]"
        />
        <StatCard
          label="INACTIVOS > 24H"
          value={String(stalledDevices.length)}
          sub="requieren revisión"
          dotClassName="bg-destructive"
        />
      </div>

      {!activeSchedule && (
        <AlertBanner>
          No hay configuración activa. Los dispositivos no mostrarán recordatorios.
        </AlertBanner>
      )}
      {activeMessageCount < MIN_ACTIVE_MESSAGES && (
        <AlertBanner>
          Pocos mensajes activos. Los usuarios verán los mismos mensajes repetidamente.
        </AlertBanner>
      )}
      {stalledDevices.length > 0 && (
        <AlertBanner>
          {stalledDevices.length} dispositivos llevan más de 24 horas sin reportarse.{' '}
          <Link to="/devices" className="font-semibold underline">
            Revisa la sección Dispositivos.
          </Link>
        </AlertBanner>
      )}

      <Card>
        <CardHeader className="border-b border-border py-4">
          <h2 className="font-heading text-sm font-semibold text-foreground">
            Dispositivos recientes
          </h2>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Equipo</TableHead>
                <TableHead>Usuario</TableHead>
                <TableHead>Último contacto</TableHead>
                <TableHead>Versión</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentDevices.map((device) => (
                <TableRow key={device.id}>
                  <TableCell className="font-semibold text-foreground">
                    {device.machineName}
                  </TableCell>
                  <TableCell>{device.user.username}</TableCell>
                  <TableCell>{formatRelativeTime(device.lastSeen)}</TableCell>
                  <TableCell>{device.appVersion}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="flex justify-end p-4">
            <Link to="/devices" className="text-sm font-semibold text-primary hover:underline">
              Ver todos →
            </Link>
          </div>
        </CardContent>
      </Card>

      <Dialog open={scheduleDialogOpen} onOpenChange={setScheduleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cambiar schedule</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            {inactiveSchedules.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No hay otras configuraciones para activar.
              </p>
            )}
            {inactiveSchedules.map((schedule) => (
              <div
                key={schedule.id}
                className="flex items-center justify-between rounded-lg border border-border p-3"
              >
                <div>
                  <div className="font-medium text-foreground">{schedule.label}</div>
                  <div className="text-xs text-muted-foreground">
                    Horarios: {schedule.times.join(', ')} · Popup de {schedule.durationSeconds} seg
                  </div>
                </div>
                <Button
                  size="sm"
                  disabled={activateSchedule.isPending}
                  onClick={() =>
                    activateSchedule.mutate(schedule.id, {
                      onSuccess: () => setScheduleDialogOpen(false),
                    })
                  }
                >
                  Activar
                </Button>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function StatCard({
  label,
  value,
  sub,
  dotClassName,
}: {
  label: string
  value: string
  sub: string
  dotClassName: string
}) {
  return (
    <Card>
      <CardContent className="p-[22px]">
        <div className="mb-3.5 flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${dotClassName}`} />
          <span className="text-xs font-semibold tracking-wide text-muted-foreground">
            {label}
          </span>
        </div>
        <div className="font-heading text-[28px] font-bold text-foreground">{value}</div>
        <div className="mt-1.5 text-xs text-muted-foreground/80">{sub}</div>
      </CardContent>
    </Card>
  )
}

function AlertBanner({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-center gap-2.5 rounded-[10px] border border-warning/40 bg-warning/10 px-4.5 py-3.5">
      <span className="h-2 w-2 flex-none rounded-full bg-warning" />
      <div className="text-sm text-foreground/80">{children}</div>
    </div>
  )
}

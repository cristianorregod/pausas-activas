import { useMemo, useState } from 'react'
import Papa from 'papaparse'
import { useReminderReports } from '@/hooks/useReports'
import { useDevices } from '@/hooks/useDevices'
import { useUsers } from '@/hooks/useUsers'
import { formatDateTime } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { ReportListParams } from '@/api/reports'

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10)
}

function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max)}…` : text
}

export default function Reports() {
  const sevenDaysAgo = useMemo(() => {
    const d = new Date()
    d.setDate(d.getDate() - 7)
    return d
  }, [])

  const [fromDate, setFromDate] = useState(isoDate(sevenDaysAgo))
  const [toDate, setToDate] = useState(isoDate(new Date()))
  const [deviceId, setDeviceId] = useState('all')
  const [userId, setUserId] = useState('all')
  const [appliedParams, setAppliedParams] = useState<ReportListParams>({})

  const devicesQuery = useDevices({})
  const usersQuery = useUsers()
  const reportsQuery = useReminderReports(appliedParams)

  const devices = devicesQuery.data?.data ?? []
  const users = usersQuery.data?.data ?? []
  const reports = useMemo(() => reportsQuery.data?.data ?? [], [reportsQuery.data])
  const summary = reportsQuery.data?.meta.summary

  const mostFrequentMessage = useMemo(() => {
    if (reports.length === 0) return null
    const counts = new Map<string, { content: string; count: number }>()
    for (const report of reports) {
      const entry = counts.get(report.message.id)
      counts.set(report.message.id, {
        content: report.message.content,
        count: (entry?.count ?? 0) + 1,
      })
    }
    return [...counts.values()].sort((a, b) => b.count - a.count)[0]
  }, [reports])

  const applyFilters = () => {
    setAppliedParams({
      from: `${fromDate}T00:00:00.000Z`,
      to: `${toDate}T23:59:59.999Z`,
      deviceId: deviceId === 'all' ? undefined : deviceId,
      userId: userId === 'all' ? undefined : userId,
    })
  }

  const exportCsv = () => {
    const csv = Papa.unparse(
      reports.map((r) => ({
        fecha: formatDateTime(r.shownAt),
        usuario: r.user.username,
        equipo: r.device.machineName,
        mensaje: r.message.content,
      }))
    )
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `reporte-recordatorios-${fromDate}-a-${toDate}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <TooltipProvider>
      <div>
        <div className="mb-5 flex flex-wrap items-end gap-3">
          <div>
            <Label>Desde</Label>
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="mt-1.5"
            />
          </div>
          <div>
            <Label>Hasta</Label>
            <Input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="mt-1.5"
            />
          </div>
          <div className="min-w-[200px]">
            <Label>Dispositivo</Label>
            <Select value={deviceId} onValueChange={setDeviceId}>
              <SelectTrigger className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {devices.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.machineName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-[200px]">
            <Label>Usuario</Label>
            <Select value={userId} onValueChange={setUserId}>
              <SelectTrigger className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {users.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.username}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={applyFilters}>Aplicar filtros</Button>
          <Button variant="outline" onClick={exportCsv} disabled={reports.length === 0}>
            Exportar CSV
          </Button>
        </div>

        <div className="mb-6 grid grid-cols-3 gap-5">
          <Card>
            <CardContent className="p-5">
              <div className="mb-2 text-xs font-semibold text-muted-foreground">
                TOTAL RECORDATORIOS
              </div>
              <div className="font-heading text-2xl font-bold text-foreground">
                {summary?.totalReminders ?? reports.length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="mb-2 text-xs font-semibold text-muted-foreground">
                DISPOSITIVOS ÚNICOS
              </div>
              <div className="font-heading text-2xl font-bold text-foreground">
                {summary?.uniqueDevices ?? new Set(reports.map((r) => r.device.id)).size}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="mb-2 text-xs font-semibold text-muted-foreground">
                MENSAJE MÁS FRECUENTE (en esta página)
              </div>
              <div className="mt-0.5 font-heading text-sm font-semibold text-foreground">
                {mostFrequentMessage ? `"${truncate(mostFrequentMessage.content, 60)}"` : '—'}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="rounded-xl border border-border bg-card">
          {reports.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No hay recordatorios en el período seleccionado.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha / hora</TableHead>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Equipo</TableHead>
                  <TableHead>Mensaje</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reports.map((report) => (
                  <TableRow key={report.id}>
                    <TableCell>{formatDateTime(report.shownAt)}</TableCell>
                    <TableCell>{report.user.username}</TableCell>
                    <TableCell>{report.device.machineName}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {report.message.content.length > 60 ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="cursor-default">
                              {truncate(report.message.content, 60)}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-sm">
                            {report.message.content}
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        report.message.content
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </div>
    </TooltipProvider>
  )
}

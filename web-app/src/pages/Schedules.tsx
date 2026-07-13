import { useState } from 'react'
import {
  useSchedules,
  useCreateSchedule,
  useUpdateSchedule,
  useActivateSchedule,
  useDeleteSchedule,
} from '@/hooks/useSchedules'
import { Button } from '@/components/ui/button'
import { ScheduleFormDialog, type ScheduleFormValues } from '@/components/ScheduleFormDialog'
import { ConfirmDialog, deleteConfirmCopy } from '@/components/ConfirmDialog'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Schedule } from '@/types/api'

export default function Schedules() {
  const schedulesQuery = useSchedules()
  const createSchedule = useCreateSchedule()
  const updateSchedule = useUpdateSchedule()
  const activateSchedule = useActivateSchedule()
  const deleteSchedule = useDeleteSchedule()

  const [formOpen, setFormOpen] = useState(false)
  const [editingSchedule, setEditingSchedule] = useState<Schedule | undefined>()
  const [deletingSchedule, setDeletingSchedule] = useState<Schedule | undefined>()

  const schedules = [...(schedulesQuery.data?.data ?? [])].sort(
    (a, b) => Number(b.isActive) - Number(a.isActive)
  )

  const openCreate = () => {
    setEditingSchedule(undefined)
    setFormOpen(true)
  }

  const openEdit = (schedule: Schedule) => {
    setEditingSchedule(schedule)
    setFormOpen(true)
  }

  const handleSubmit = (values: ScheduleFormValues) => {
    if (editingSchedule) {
      updateSchedule.mutate(
        { id: editingSchedule.id, body: values },
        { onSuccess: () => setFormOpen(false) }
      )
    } else {
      createSchedule.mutate(values, { onSuccess: () => setFormOpen(false) })
    }
  }

  return (
    <div>
      <div className="mb-5 flex justify-end">
        <Button onClick={openCreate}>+ Nueva configuración</Button>
      </div>

      <div className="flex flex-col gap-4">
        {schedules.map((schedule) => (
          <div
            key={schedule.id}
            className={cn(
              'flex items-center justify-between rounded-xl border bg-card p-[22px_24px]',
              schedule.isActive ? 'border-l-4 border-l-primary border-primary/30' : 'border-border'
            )}
          >
            <div className="flex-1">
              <div className="mb-2 flex items-center gap-2.5">
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    schedule.isActive ? 'bg-success' : 'bg-muted-foreground'
                  )}
                />
                <span
                  className={cn(
                    'text-[11px] font-bold tracking-wide',
                    schedule.isActive ? 'text-success' : 'text-muted-foreground'
                  )}
                >
                  {schedule.isActive ? 'ACTIVO' : 'INACTIVO'}
                </span>
              </div>
              <div className="mb-1.5 font-heading text-base font-semibold text-foreground">
                {schedule.label}
              </div>
              <div className="text-[13px] text-muted-foreground">
                Horarios: {schedule.times.join(', ')} · Popup de {schedule.durationSeconds} seg ·
                Creada por {schedule.createdBy.username} · {formatDate(schedule.createdAt)}
              </div>
            </div>

            {schedule.isActive ? (
              <div className="px-3.5 py-2 text-xs font-semibold text-muted-foreground">
                Solo lectura
              </div>
            ) : (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  disabled={activateSchedule.isPending}
                  onClick={() => activateSchedule.mutate(schedule.id)}
                >
                  Activar
                </Button>
                <Button size="sm" variant="outline" onClick={() => openEdit(schedule)}>
                  Editar
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-destructive"
                  onClick={() => setDeletingSchedule(schedule)}
                >
                  Eliminar
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>

      <ScheduleFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        schedule={editingSchedule}
        isSubmitting={createSchedule.isPending || updateSchedule.isPending}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={Boolean(deletingSchedule)}
        onOpenChange={(open) => !open && setDeletingSchedule(undefined)}
        title="Eliminar configuración"
        description={deleteConfirmCopy(deletingSchedule?.label ?? '')}
        isConfirming={deleteSchedule.isPending}
        onConfirm={() =>
          deletingSchedule &&
          deleteSchedule.mutate(deletingSchedule.id, {
            onSuccess: () => setDeletingSchedule(undefined),
          })
        }
      />
    </div>
  )
}

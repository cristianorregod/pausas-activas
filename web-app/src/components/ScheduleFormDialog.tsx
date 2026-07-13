import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import type { Schedule } from '@/types/api'

const AVAILABLE_TIMES = [
  '08:00',
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
]

const MIN_TIMES = 2
const MAX_TIMES = 6

const scheduleSchema = z.object({
  label: z.string().trim().min(1, 'Requerido').max(100, 'Máximo 100 caracteres'),
  times: z
    .array(z.string())
    .min(MIN_TIMES, `Elegí al menos ${MIN_TIMES} horarios`)
    .max(MAX_TIMES, `Máximo ${MAX_TIMES} horarios`),
  durationSeconds: z.coerce
    .number()
    .int('Debe ser un número entero')
    .min(5, 'Mínimo 5 segundos')
    .max(300, 'Máximo 300 segundos'),
})

export type ScheduleFormValues = z.infer<typeof scheduleSchema>

interface ScheduleFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  schedule?: Schedule
  isSubmitting: boolean
  onSubmit: (values: ScheduleFormValues) => void
}

export function ScheduleFormDialog({
  open,
  onOpenChange,
  schedule,
  isSubmitting,
  onSubmit,
}: ScheduleFormDialogProps) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ScheduleFormValues>({
    resolver: zodResolver(scheduleSchema),
    defaultValues: {
      label: schedule?.label ?? '',
      times: schedule?.times ?? [],
      durationSeconds: schedule?.durationSeconds ?? 30,
    },
  })

  useEffect(() => {
    if (open) {
      reset({
        label: schedule?.label ?? '',
        times: schedule?.times ?? [],
        durationSeconds: schedule?.durationSeconds ?? 30,
      })
    }
  }, [open, schedule, reset])

  const times = watch('times')
  const durationSeconds = watch('durationSeconds')

  const toggleTime = (time: string) => {
    const next = times.includes(time)
      ? times.filter((t) => t !== time)
      : [...times, time].sort()
    setValue('times', next, { shouldValidate: true })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{schedule ? 'Editar configuración' : 'Nueva configuración'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div>
            <Label htmlFor="label">Nombre</Label>
            <Input id="label" className="mt-1.5" {...register('label')} />
            {errors.label && (
              <p className="mt-1.5 text-xs text-destructive">{errors.label.message}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <Label>Horarios</Label>
              <span className="text-xs text-muted-foreground">
                {times.length}/{MAX_TIMES} seleccionados
              </span>
            </div>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {AVAILABLE_TIMES.map((time) => {
                const selected = times.includes(time)
                return (
                  <Button
                    key={time}
                    type="button"
                    size="sm"
                    variant={selected ? 'default' : 'outline'}
                    className={cn(!selected && 'text-foreground')}
                    onClick={() => toggleTime(time)}
                  >
                    {time}
                  </Button>
                )
              })}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Elegí entre {MIN_TIMES} y {MAX_TIMES} horarios, entre las 08:00 y las 16:00
            </p>
            {errors.times && (
              <p className="mt-1.5 text-xs text-destructive">{errors.times.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="durationSeconds">Duración del popup (segundos)</Label>
            <Input
              id="durationSeconds"
              type="number"
              className="mt-1.5"
              {...register('durationSeconds')}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Cuántos segundos permanece visible el popup (entre 5 y 300)
            </p>
            {errors.durationSeconds && (
              <p className="mt-1.5 text-xs text-destructive">
                {errors.durationSeconds.message}
              </p>
            )}
          </div>

          {times.length > 0 && Number(durationSeconds) > 0 && (
            <p className="rounded-md bg-muted p-3 text-sm text-foreground">
              El popup aparecerá a las <strong>{times.join(', ')}</strong> y se cerrará
              automáticamente a los <strong>{durationSeconds} segundos</strong>.
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {schedule ? 'Guardar' : 'Crear'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

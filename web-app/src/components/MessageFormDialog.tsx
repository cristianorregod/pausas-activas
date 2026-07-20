import { useEffect, useMemo } from 'react'
import { useForm, useWatch } from 'react-hook-form'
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
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { EXERCISES_CATALOG, MAX_MESSAGE_EXERCISES } from '@/constants/exercises'
import type { Message } from '@/types/api'

function createMessageSchema(allowedExercises: string[]) {
  return z.object({
    title: z.string().trim().min(1, 'El título es obligatorio').max(120, 'Máximo 120 caracteres'),
    content: z.string().trim().min(10, 'Mínimo 10 caracteres').max(300, 'Máximo 300 caracteres'),
    exercises: z.array(z.string())
      .min(1, 'Selecciona al menos 1 ejercicio')
      .max(MAX_MESSAGE_EXERCISES, `Máximo ${MAX_MESSAGE_EXERCISES} ejercicios`)
      .refine(
        (exercises) => exercises.every((exercise) => allowedExercises.includes(exercise)),
        'Selecciona solo ejercicios disponibles'
      ),
    isActive: z.boolean(),
  })
}

export type MessageFormValues = {
  title: string
  content: string
  exercises: string[]
  isActive: boolean
}

interface MessageFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  message?: Message
  existingContents: string[]
  isSubmitting: boolean
  onSubmit: (values: MessageFormValues) => void
}

export function MessageFormDialog({
  open,
  onOpenChange,
  message,
  existingContents,
  isSubmitting,
  onSubmit,
}: MessageFormDialogProps) {
  const allowedExercises = useMemo(
    () => Array.from(new Set([...EXERCISES_CATALOG, ...(message?.exercises ?? [])])),
    [message?.exercises]
  )

  const messageSchema = useMemo(
    () => createMessageSchema(allowedExercises),
    [allowedExercises]
  )

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors },
  } = useForm<MessageFormValues>({
    resolver: zodResolver(messageSchema),
    defaultValues: {
      title: message?.title ?? '',
      content: message?.content ?? '',
      exercises: message?.exercises ?? [],
      isActive: message?.isActive ?? true,
    },
  })

  useEffect(() => {
    if (open) {
      reset({
        title: message?.title ?? '',
        content: message?.content ?? '',
        exercises: message?.exercises ?? [],
        isActive: message?.isActive ?? true,
      })
    }
  }, [open, message, reset])

  const title = useWatch({ control, name: 'title' }) ?? ''
  const content = useWatch({ control, name: 'content' }) ?? ''
  const selectedExercises = useWatch({ control, name: 'exercises' }) ?? []
  const isActive = useWatch({ control, name: 'isActive' })
  const isDuplicate = existingContents.some(
    (existing) => existing.trim() === content.trim() && existing.trim() !== (message?.content ?? '').trim()
  )

  const toggleExercise = (exercise: string, checked: boolean) => {
    const nextExercises = checked
      ? [...selectedExercises, exercise]
      : selectedExercises.filter((selected) => selected !== exercise)

    setValue('exercises', nextExercises, { shouldDirty: true, shouldValidate: true })
  }

  const removeExercise = (exercise: string) => {
    setValue(
      'exercises',
      selectedExercises.filter((selected) => selected !== exercise),
      { shouldDirty: true, shouldValidate: true }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{message ? 'Editar mensaje' : 'Nuevo mensaje'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div>
            <Label htmlFor="title">Título</Label>
            <Input id="title" className="mt-1.5" {...register('title')} />
            <div className="mt-1.5 flex items-center justify-between text-xs">
              <span className="text-muted-foreground">{title.length} / 120 caracteres</span>
              {errors.title && <span className="text-destructive">{errors.title.message}</span>}
            </div>
          </div>

          <div>
            <Label htmlFor="content">Contenido</Label>
            <Textarea id="content" rows={4} className="mt-1.5" {...register('content')} />
            <div className="mt-1.5 flex items-center justify-between text-xs">
              <span className="text-muted-foreground">{content.length} / 300 caracteres</span>
              {errors.content && <span className="text-destructive">{errors.content.message}</span>}
            </div>
            {isDuplicate && (
              <p className="mt-1 text-xs text-warning-foreground">
                Ya existe un mensaje con este mismo texto. Podés guardarlo igual si es intencional.
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between gap-3">
              <Label>Ejercicios</Label>
              <span className="text-xs text-muted-foreground">
                {selectedExercises.length} / {MAX_MESSAGE_EXERCISES} ejercicios
              </span>
            </div>

            {selectedExercises.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {selectedExercises.map((exercise) => (
                  <Badge key={exercise} variant="secondary" className="gap-1.5 pr-1.5">
                    {exercise}
                    <button
                      type="button"
                      className="rounded px-1 text-muted-foreground hover:text-foreground"
                      onClick={() => removeExercise(exercise)}
                      aria-label={`Quitar ${exercise}`}
                    >
                      ×
                    </button>
                  </Badge>
                ))}
              </div>
            )}

            <div className="mt-3 grid max-h-52 gap-2 overflow-y-auto rounded-md border border-border p-3 sm:grid-cols-2">
              {EXERCISES_CATALOG.map((exercise) => {
                const checked = selectedExercises.includes(exercise)
                const disabled = !checked && selectedExercises.length >= MAX_MESSAGE_EXERCISES

                return (
                  <label
                    key={exercise}
                    className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50"
                  >
                    <Checkbox
                      checked={checked}
                      disabled={disabled}
                      onCheckedChange={(nextChecked) => toggleExercise(exercise, nextChecked === true)}
                    />
                    <span>{exercise}</span>
                  </label>
                )
              })}
            </div>

            {errors.exercises && (
              <p className="mt-1.5 text-xs text-destructive">{errors.exercises.message}</p>
            )}
          </div>

          {!message && (
            <div className="flex items-center gap-2">
              <Checkbox
                id="isActive"
                checked={isActive}
                onCheckedChange={(checked) => setValue('isActive', checked === true)}
              />
              <Label htmlFor="isActive" className="cursor-pointer font-normal">
                Activar inmediatamente
              </Label>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {message ? 'Guardar' : 'Crear'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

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
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import type { Message } from '@/types/api'

const messageSchema = z.object({
  content: z.string().trim().min(10, 'Mínimo 10 caracteres').max(300, 'Máximo 300 caracteres'),
  isActive: z.boolean(),
})

export type MessageFormValues = z.infer<typeof messageSchema>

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
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<MessageFormValues>({
    resolver: zodResolver(messageSchema),
    defaultValues: {
      content: message?.content ?? '',
      isActive: message?.isActive ?? true,
    },
  })

  useEffect(() => {
    if (open) {
      reset({ content: message?.content ?? '', isActive: message?.isActive ?? true })
    }
  }, [open, message, reset])

  const content = watch('content') ?? ''
  const isActive = watch('isActive')
  const isDuplicate = existingContents.some(
    (existing) => existing.trim() === content.trim() && existing.trim() !== (message?.content ?? '').trim()
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{message ? 'Editar mensaje' : 'Nuevo mensaje'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-3">
          <div>
            <Textarea rows={4} {...register('content')} />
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

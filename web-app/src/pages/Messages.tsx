import { useState } from 'react'
import {
  useMessages,
  useCreateMessage,
  useUpdateMessage,
  useDeleteMessage,
} from '@/hooks/useMessages'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { MessageFormDialog, type MessageFormValues } from '@/components/MessageFormDialog'
import { ConfirmDialog, deleteConfirmCopy } from '@/components/ConfirmDialog'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Message } from '@/types/api'

function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max)}…` : text
}

export default function Messages() {
  const messagesQuery = useMessages()
  const createMessage = useCreateMessage()
  const updateMessage = useUpdateMessage()
  const deleteMessage = useDeleteMessage()

  const [formOpen, setFormOpen] = useState(false)
  const [editingMessage, setEditingMessage] = useState<Message | undefined>()
  const [deletingMessage, setDeletingMessage] = useState<Message | undefined>()

  const messages = messagesQuery.data?.data ?? []
  const activeCount = messages.filter((m) => m.isActive).length

  const openCreate = () => {
    setEditingMessage(undefined)
    setFormOpen(true)
  }

  const openEdit = (message: Message) => {
    setEditingMessage(message)
    setFormOpen(true)
  }

  const handleSubmit = (values: MessageFormValues) => {
    if (editingMessage) {
      updateMessage.mutate(
        { id: editingMessage.id, body: values },
        { onSuccess: () => setFormOpen(false) }
      )
    } else {
      createMessage.mutate(values, { onSuccess: () => setFormOpen(false) })
    }
  }

  return (
    <TooltipProvider>
      <div>
        <div className="mb-5 flex items-center justify-between">
          <Button onClick={openCreate}>+ Nuevo mensaje</Button>
          <div className="text-sm text-muted-foreground">
            Activos: {activeCount} · Inactivos: {messages.length - activeCount}
          </div>
        </div>

        {messages.length > 0 && activeCount === 0 && (
          <div className="mb-5 rounded-[10px] border border-warning/40 bg-warning/10 px-4.5 py-3.5 text-sm text-foreground/80">
            No hay mensajes activos. Los popups no mostrarán contenido hasta que actives al menos
            un mensaje.
          </div>
        )}

        <div className="rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mensaje</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Fecha creación</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {messages.map((message) => (
                <TableRow key={message.id}>
                  <TableCell>
                    {message.content.length > 80 ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="cursor-default">
                            {truncate(message.content, 80)}
                          </span>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-sm">{message.content}</TooltipContent>
                      </Tooltip>
                    ) : (
                      message.content
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={message.isActive}
                        onCheckedChange={(checked) =>
                          updateMessage.mutate({ id: message.id, body: { isActive: checked } })
                        }
                      />
                      <span
                        className={cn(
                          'text-xs',
                          message.isActive ? 'text-success' : 'text-muted-foreground'
                        )}
                      >
                        {message.isActive ? 'Activo' : 'Inactivo'}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>{formatDate(message.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-3 text-sm">
                      <button
                        className="text-muted-foreground hover:text-foreground"
                        onClick={() => openEdit(message)}
                      >
                        Editar
                      </button>
                      <button
                        className="text-destructive hover:underline"
                        onClick={() => setDeletingMessage(message)}
                      >
                        Eliminar
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <MessageFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          message={editingMessage}
          existingContents={messages.map((m) => m.content)}
          isSubmitting={createMessage.isPending || updateMessage.isPending}
          onSubmit={handleSubmit}
        />

        <ConfirmDialog
          open={Boolean(deletingMessage)}
          onOpenChange={(open) => !open && setDeletingMessage(undefined)}
          title="Eliminar mensaje"
          description={deleteConfirmCopy('este mensaje')}
          isConfirming={deleteMessage.isPending}
          onConfirm={() =>
            deletingMessage &&
            deleteMessage.mutate(deletingMessage.id, {
              onSuccess: () => setDeletingMessage(undefined),
            })
          }
        />
      </div>
    </TooltipProvider>
  )
}

import { useMemo, useState } from 'react'
import { useUsers, useCreateUser, useUpdateUser, useDeleteUser } from '@/hooks/useUsers'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { UserFormDialog, type UserFormValues } from '@/components/UserFormDialog'
import { ConfirmDialog, deleteConfirmCopy } from '@/components/ConfirmDialog'
import { formatDate } from '@/lib/format'
import type { Role, User } from '@/types/api'

export default function Users() {
  const { user: currentUser } = useAuth()
  const usersQuery = useUsers()
  const createUser = useCreateUser()
  const updateUser = useUpdateUser()
  const deleteUser = useDeleteUser()

  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [deletingUser, setDeletingUser] = useState<User | undefined>()

  const users = useMemo(() => usersQuery.data?.data ?? [], [usersQuery.data])
  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return users
    return users.filter(
      (u) => u.username.toLowerCase().includes(term) || u.email.toLowerCase().includes(term)
    )
  }, [users, search])

  const handleCreate = (values: UserFormValues) => {
    createUser.mutate(values, { onSuccess: () => setFormOpen(false) })
  }

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <Input
          placeholder="Buscar por usuario o email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-[280px]"
        />
        <Button onClick={() => setFormOpen(true)}>+ Nuevo usuario</Button>
      </div>

      <div className="rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Usuario</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Fecha alta</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.map((user) => {
              const isSelf = user.id === currentUser?.id
              return (
                <TableRow key={user.id}>
                  <TableCell className="font-semibold text-foreground">
                    {user.username}
                  </TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Select
                      value={user.role}
                      onValueChange={(role: Role) =>
                        updateUser.mutate({ id: user.id, body: { role } })
                      }
                    >
                      <SelectTrigger className="h-8 w-[110px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="user">Usuario</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={user.isActive}
                        disabled={isSelf}
                        onCheckedChange={(checked) =>
                          updateUser.mutate({ id: user.id, body: { isActive: checked } })
                        }
                      />
                      <Badge variant={user.isActive ? 'default' : 'secondary'}>
                        {user.isActive ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>{formatDate(user.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <button
                      className="text-sm text-destructive hover:underline disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline"
                      disabled={isSelf}
                      title={isSelf ? 'No podés eliminar tu propia cuenta' : undefined}
                      onClick={() => setDeletingUser(user)}
                    >
                      Eliminar
                    </button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      <UserFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        isSubmitting={createUser.isPending}
        onSubmit={handleCreate}
      />

      <ConfirmDialog
        open={Boolean(deletingUser)}
        onOpenChange={(open) => !open && setDeletingUser(undefined)}
        title="Eliminar usuario"
        description={deleteConfirmCopy(deletingUser?.username ?? '')}
        isConfirming={deleteUser.isPending}
        onConfirm={() =>
          deletingUser &&
          deleteUser.mutate(deletingUser.id, { onSuccess: () => setDeletingUser(undefined) })
        }
      />
    </div>
  )
}

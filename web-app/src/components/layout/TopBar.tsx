import { useLocation } from 'react-router-dom'
import { useAuth, useLogout } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'

const titleByPath: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/schedules': 'Schedules',
  '/messages': 'Mensajes',
  '/users': 'Usuarios',
  '/devices': 'Dispositivos',
  '/reports': 'Reportes',
}

function initials(username: string) {
  return username.slice(0, 2).toUpperCase()
}

export function TopBar() {
  const location = useLocation()
  const { user } = useAuth()
  const logout = useLogout()
  const title = titleByPath[location.pathname] ?? ''

  return (
    <header className="flex h-16 flex-none items-center justify-between border-b border-border bg-card px-8">
      <div className="font-heading text-base font-semibold text-foreground">{title}</div>
      <div className="flex items-center gap-3.5">
        <div className="flex items-center gap-2">
          <Avatar className="h-[30px] w-[30px]">
            <AvatarFallback className="bg-accent font-heading text-xs font-semibold text-foreground">
              {user ? initials(user.username) : ''}
            </AvatarFallback>
          </Avatar>
          <span className="text-sm font-semibold text-foreground">{user?.username}</span>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
        >
          Salir
        </Button>
      </div>
    </header>
  )
}

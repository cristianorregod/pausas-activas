import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/utils'

const navItems = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/schedules', label: 'Schedules' },
  { to: '/messages', label: 'Mensajes' },
  { to: '/users', label: 'Usuarios' },
  { to: '/devices', label: 'Dispositivos' },
  { to: '/reports', label: 'Reportes' },
]

export function Sidebar() {
  return (
    <aside className="flex w-[240px] flex-none flex-col bg-sidebar py-6 text-sidebar-foreground">
      <div className="mb-3 border-b border-white/10 px-6 pb-6">
        <div className="flex items-baseline gap-1.5">
          <span className="font-heading text-xl font-bold text-primary">IDICO</span>
          <span className="text-[9px] font-semibold text-primary">TM SM</span>
        </div>
        <div className="mt-1 text-[9px] font-semibold tracking-wider text-white/45">
          PAUSAS ACTIVAS · ADMIN
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-0.5 px-3">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                'rounded-lg border-l-[3px] border-transparent px-3.5 py-2.5 font-heading text-[13.5px] font-medium text-white/60 transition-colors',
                isActive && 'border-sidebar-active bg-sidebar-active/[0.16] font-semibold text-white'
              )
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}

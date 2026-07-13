import { Navigate, Outlet } from 'react-router-dom'
import { useAuth, useProactiveRefresh } from '@/hooks/useAuth'

export function ProtectedRoute() {
  const { user, isAuthenticated } = useAuth()
  useProactiveRefresh()

  if (!isAuthenticated || user?.role !== 'admin') {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export function AdminGuard({ permission }: { permission?: string }) {
  const { isAuthenticated, isLoading, hasPermission } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50 p-6">
        <div className="text-sm font-medium text-stone-600">Verifying session...</div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }

  if (permission && !hasPermission(permission)) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <h2 className="text-lg font-semibold text-rose-950">Access Denied</h2>
        <p className="mt-2 text-sm text-rose-800">
          Your account does not have permission ({permission}) to view this section.
        </p>
      </div>
    )
  }

  return <Outlet />
}

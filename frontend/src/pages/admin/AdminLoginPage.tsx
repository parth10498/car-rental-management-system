import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CarFront, Lock } from 'lucide-react'
import { extractApiError } from '../../api/client'
import { PageMeta } from '../../components/PageMeta'
import { useToast } from '../../components/ToastContext'
import { useAuth } from '../../hooks/useAuth'
import { adminLoginSchema, type AdminLoginFormValues } from '../../schemas/forms'

export function AdminLoginPage() {
  const { isAuthenticated, login } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from || '/admin'

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginFormValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: '', password: '', remember: false },
  })

  if (isAuthenticated) {
    return <Navigate to={from} replace />
  }

  const onSubmit = async (values: AdminLoginFormValues) => {
    try {
      await login(values)
      notify('Welcome back!', 'success')
      navigate(from, { replace: true })
    } catch (err) {
      const apiErr = extractApiError(err)
      setError('email', { message: apiErr.message })
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-900 px-4 py-12">
      <PageMeta title="Admin Sign In — RoyalDrive Rentals" />
      <div className="w-full max-w-md rounded-2xl border border-stone-800 bg-white p-8 shadow-2xl">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-stone-900 text-amber-400">
            <CarFront className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-serif text-xl font-bold text-stone-900">Administrator Sign In</h1>
            <p className="text-xs text-stone-500">Fleet, bookings, and dispatch management</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-stone-800">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              {...register('email')}
              className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
            />
            {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-stone-800">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              {...register('password')}
              className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
            />
            {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
          </div>

          <label className="flex items-center gap-2 text-xs text-stone-600">
            <input type="checkbox" {...register('remember')} className="h-4 w-4 rounded border-stone-300" />
            Keep me signed in
          </label>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-3 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  )
}

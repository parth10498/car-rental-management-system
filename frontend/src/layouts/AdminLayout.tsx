import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  CalendarDays,
  CalendarOff,
  CarFront,
  ClipboardList,
  Clock,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Settings,
  Sparkles,
  Tag,
  UserCheck,
  UserCircle,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../components/ToastContext'

interface NavItem {
  to: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  permission?: string
  end?: boolean
}

const navItems: NavItem[] = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/bookings', label: 'Bookings', icon: ClipboardList, permission: 'bookings.view' },
  { to: '/admin/calendar', label: 'Calendar', icon: CalendarDays, permission: 'calendar.manage' },
  { to: '/admin/blocks', label: 'Blocked Dates', icon: CalendarOff, permission: 'calendar.manage' },
  { to: '/admin/cars', label: 'Fleet', icon: CarFront, permission: 'cars.manage' },
  { to: '/admin/drivers', label: 'Drivers', icon: UserCheck, permission: 'cars.manage' },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree, permission: 'cars.manage' },
  { to: '/admin/occasions', label: 'Occasions', icon: Sparkles, permission: 'cars.manage' },
  { to: '/admin/time-slots', label: 'Time Slots', icon: Clock, permission: 'cars.manage' },
  { to: '/admin/coupons', label: 'Coupons & Offers', icon: Tag, permission: 'cars.manage' },
  { to: '/admin/customers', label: 'Customers', icon: Users, permission: 'customers.view' },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3, permission: 'reports.view' },
  { to: '/admin/enquiries', label: 'Enquiries', icon: Mail, permission: 'enquiries.manage' },
  { to: '/admin/settings', label: 'Settings', icon: Settings, permission: 'settings.manage' },
  { to: '/admin/profile', label: 'Profile', icon: UserCircle },
]

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user, hasPermission, logout } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const visibleItems = navItems.filter((item) => !item.permission || hasPermission(item.permission))

  const breadcrumbs = location.pathname
    .split('/')
    .filter(Boolean)
    .map((segment, index, arr) => ({
      label: segment.replace(/-/g, ' '),
      path: '/' + arr.slice(0, index + 1).join('/'),
      isLast: index === arr.length - 1,
    }))

  const handleLogout = async () => {
    await logout()
    notify('Signed out of admin portal.', 'info')
    navigate('/admin/login')
  }

  const sidebarContent = (
    <div className="flex h-full flex-col overflow-hidden bg-rd-dark text-[#E4E2DE]">
      <div className="flex items-center justify-between border-b border-[#2A2A28] px-5 py-4">
        <Link to="/admin" className="flex items-center gap-2.5 text-white" onClick={() => setSidebarOpen(false)}>
          <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-rd-primary text-white">
            <CarFront className="h-4 w-4" />
          </span>
          <span className="font-serif text-base font-semibold tracking-tight">Admin Console</span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="rounded-sm p-1 text-[#A8A19A] hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Admin navigation" className="rd-sidebar-scroll flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {visibleItems.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-sm px-3 py-2 text-sm font-medium transition duration-150 ${
                  isActive
                    ? 'bg-rd-primary text-white'
                    : 'text-[#CFCAC4] hover:bg-[#232421] hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </NavLink>
          )
        })}
      </nav>

      <div className="border-t border-[#2A2A28] p-4">
        <div className="mb-3 truncate text-xs text-[#A8A19A]">
          Signed in as <strong className="text-[#FBF9F5]">{user?.name}</strong>
        </div>
        <div className="flex gap-2">
          <Link
            to="/"
            className="flex-1 rounded-sm border border-[#3A3A36] px-3 py-1.5 text-center text-xs font-medium text-[#E4E2DE] transition hover:bg-[#232421]"
          >
            Public Site
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-sm bg-[#232421] px-3 py-1.5 text-xs font-medium text-[#E4E2DE] transition hover:bg-rose-700 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-rd-bg text-rd-ink">
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">{sidebarContent}</aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-rd-dark/65" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-64 max-w-[80vw]">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-rd-border bg-rd-card px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation sidebar"
              className="rounded-sm border border-rd-border p-2 text-rd-ink hover:bg-rd-surface-low lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs capitalize text-rd-muted">
              {breadcrumbs.map((crumb, idx) => (
                <span key={crumb.path} className="flex items-center gap-1.5">
                  {idx > 0 && <span>/</span>}
                  {crumb.isLast ? (
                    <span className="font-semibold text-rd-ink">{crumb.label}</span>
                  ) : (
                    <Link to={crumb.path} className="hover:text-rd-primary">
                      {crumb.label}
                    </Link>
                  )}
                </span>
              ))}
            </nav>
          </div>

          <Link
            to="/admin/profile"
            className="text-xs font-medium text-rd-muted hover:text-rd-primary"
          >
            {user?.email}
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

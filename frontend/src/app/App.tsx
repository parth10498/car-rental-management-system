import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AdminGuard } from '../components/AdminGuard'
import { ToastProvider } from '../components/ToastContext'
import { AuthProvider } from '../hooks/useAuth'
import { AdminLayout } from '../layouts/AdminLayout'
import { PublicLayout } from '../layouts/PublicLayout'
import { AboutPage } from '../pages/public/AboutPage'
import { BookCarPage } from '../pages/public/BookCarPage'
import { BookingSuccessPage } from '../pages/public/BookingSuccessPage'
import { CarDetailPage } from '../pages/public/CarDetailPage'
import { CarsPage } from '../pages/public/CarsPage'
import { ContactPage } from '../pages/public/ContactPage'
import { HomePage } from '../pages/public/HomePage'
import { NotFoundPage } from '../pages/public/NotFoundPage'
import { PolicyPage } from '../pages/public/PolicyPage'
import { AdminBlocksPage } from '../pages/admin/AdminBlocksPage'
import { AdminBookingDetailPage } from '../pages/admin/AdminBookingDetailPage'
import { AdminBookingsPage } from '../pages/admin/AdminBookingsPage'
import { AdminCalendarPage } from '../pages/admin/AdminCalendarPage'
import { AdminCarFormPage } from '../pages/admin/AdminCarFormPage'
import { AdminCarsPage } from '../pages/admin/AdminCarsPage'
import { AdminCategoriesPage } from '../pages/admin/AdminCategoriesPage'
import { AdminCouponsPage } from '../pages/admin/AdminCouponsPage'
import { AdminCustomersPage } from '../pages/admin/AdminCustomersPage'
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage'
import { AdminDriversPage } from '../pages/admin/AdminDriversPage'
import { AdminEnquiriesPage } from '../pages/admin/AdminEnquiriesPage'
import { AdminLoginPage } from '../pages/admin/AdminLoginPage'
import { AdminOccasionsPage } from '../pages/admin/AdminOccasionsPage'
import { AdminProfilePage } from '../pages/admin/AdminProfilePage'
import { AdminReportsPage } from '../pages/admin/AdminReportsPage'
import { AdminSettingsPage } from '../pages/admin/AdminSettingsPage'
import { AdminTimeSlotsPage } from '../pages/admin/AdminTimeSlotsPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Website */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/cars" element={<CarsPage />} />
                <Route path="/cars/:slug" element={<CarDetailPage />} />
                <Route path="/book/:slug" element={<BookCarPage />} />
                <Route path="/booking/success" element={<BookingSuccessPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/privacy" element={<PolicyPage kind="privacy" />} />
                <Route path="/terms" element={<PolicyPage kind="terms" />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>

              {/* Admin Authentication */}
              <Route path="/admin/login" element={<AdminLoginPage />} />

              {/* Admin Protected Console */}
              <Route element={<AdminGuard />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminDashboardPage />} />

                  <Route element={<AdminGuard permission="cars.manage" />}>
                    <Route path="cars" element={<AdminCarsPage />} />
                    <Route path="cars/new" element={<AdminCarFormPage />} />
                    <Route path="cars/:id/edit" element={<AdminCarFormPage />} />
                    <Route path="drivers" element={<AdminDriversPage />} />
                    <Route path="categories" element={<AdminCategoriesPage />} />
                    <Route path="occasions" element={<AdminOccasionsPage />} />
                    <Route path="time-slots" element={<AdminTimeSlotsPage />} />
                    <Route path="coupons" element={<AdminCouponsPage />} />
                  </Route>

                  <Route element={<AdminGuard permission="bookings.view" />}>
                    <Route path="bookings" element={<AdminBookingsPage />} />
                    <Route path="bookings/:id" element={<AdminBookingDetailPage />} />
                  </Route>

                  <Route element={<AdminGuard permission="calendar.manage" />}>
                    <Route path="calendar" element={<AdminCalendarPage />} />
                    <Route path="blocks" element={<AdminBlocksPage />} />
                  </Route>

                  <Route element={<AdminGuard permission="customers.view" />}>
                    <Route path="customers" element={<AdminCustomersPage />} />
                  </Route>

                  <Route element={<AdminGuard permission="reports.view" />}>
                    <Route path="reports" element={<AdminReportsPage />} />
                  </Route>

                  <Route element={<AdminGuard permission="enquiries.manage" />}>
                    <Route path="enquiries" element={<AdminEnquiriesPage />} />
                  </Route>

                  <Route element={<AdminGuard permission="settings.manage" />}>
                    <Route path="settings" element={<AdminSettingsPage />} />
                  </Route>

                  <Route path="profile" element={<AdminProfilePage />} />
                </Route>
              </Route>
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  )
}

export default App

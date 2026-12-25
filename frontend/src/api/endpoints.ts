import { apiClient, ensureCsrfCookie } from './client'
import type {
  AdminBooking,
  Amenity,
  ApiEnvelope,
  AvailabilityBlock,
  CalendarEvent,
  Car,
  CarImage,
  Category,
  Coupon,
  CustomerSummary,
  DashboardMetrics,
  Driver,
  Enquiry,
  EnquiryStatus,
  Occasion,
  PaginatedResponse,
  PublicBookingConfirmation,
  Quote,
  ReportSummary,
  SiteSettings,
  TimeSlot,
  UnavailableWindow,
  User,
} from '../types/api'

// Public endpoints
export async function fetchSiteSettings(): Promise<SiteSettings> {
  const { data } = await apiClient.get<ApiEnvelope<SiteSettings>>('/site-settings')
  return data.data
}

export async function fetchPublicCategories(): Promise<Category[]> {
  const { data } = await apiClient.get<ApiEnvelope<Category[]>>('/categories')
  return data.data
}

export async function fetchPublicOccasions(): Promise<Occasion[]> {
  const { data } = await apiClient.get<ApiEnvelope<Occasion[]>>('/occasions')
  return data.data
}

export async function fetchPublicTimeSlots(): Promise<TimeSlot[]> {
  const { data } = await apiClient.get<ApiEnvelope<TimeSlot[]>>('/time-slots')
  return data.data
}

export async function fetchPublicCars(params: Record<string, unknown>): Promise<PaginatedResponse<Car>> {
  const { data } = await apiClient.get<PaginatedResponse<Car>>('/cars', { params })
  return data
}

export async function fetchPublicCar(slug: string): Promise<Car> {
  const { data } = await apiClient.get<ApiEnvelope<Car>>(`/cars/${encodeURIComponent(slug)}`)
  return data.data
}

export async function fetchCarAvailability(
  slug: string,
  startDate: string,
  endDate: string,
  signal?: AbortSignal,
): Promise<{
  unavailable_dates: string[]
  unavailable_windows?: UnavailableWindow[]
  start_date: string
  end_date: string
}> {
  const { data } = await apiClient.get<
    ApiEnvelope<{
      unavailable_dates: string[]
      unavailable_windows?: UnavailableWindow[]
      start_date: string
      end_date: string
    }>
  >(`/cars/${encodeURIComponent(slug)}/availability`, {
    params: { start_date: startDate, end_date: endDate },
    signal,
  })
  return data.data
}

export async function calculateCarQuote(
  slug: string,
  payload: {
    start_date: string
    end_date: string
    occasion_id: number | null
    time_slot_id?: number | null
    pickup_time?: string | null
    coupon_code?: string | null
  },
  signal?: AbortSignal,
): Promise<Quote> {
  const { data } = await apiClient.post<ApiEnvelope<Quote>>(`/cars/${encodeURIComponent(slug)}/quote`, payload, {
    signal,
  })
  return data.data
}

export async function submitGuestBooking(
  payload: Record<string, unknown> | FormData,
  idempotencyKey: string,
): Promise<ApiEnvelope<PublicBookingConfirmation>> {
  await ensureCsrfCookie()
  const { data } = await apiClient.post<ApiEnvelope<PublicBookingConfirmation>>('/bookings', payload, {
    headers: {
      'Idempotency-Key': idempotencyKey,
    },
  })
  return data
}

export async function submitEnquiry(payload: Record<string, unknown>): Promise<ApiEnvelope<Enquiry>> {
  await ensureCsrfCookie()
  const { data } = await apiClient.post<ApiEnvelope<Enquiry>>('/enquiries', payload)
  return data
}

// Auth endpoints
export async function loginAdmin(payload: { email: string; password: string; remember?: boolean }): Promise<User> {
  await ensureCsrfCookie()
  const { data } = await apiClient.post<ApiEnvelope<User>>('/auth/login', payload)
  return data.data
}

export async function logoutAdmin(): Promise<void> {
  await apiClient.post('/auth/logout')
}

export async function fetchCurrentUser(): Promise<User> {
  const { data } = await apiClient.get<ApiEnvelope<User>>('/auth/me')
  return data.data
}

export async function updateAdminProfile(payload: { name: string; email: string }): Promise<User> {
  const { data } = await apiClient.put<ApiEnvelope<User>>('/admin/profile', payload)
  return data.data
}

export async function updateAdminPassword(payload: {
  current_password: string
  password: string
  password_confirmation: string
}): Promise<void> {
  await apiClient.put('/admin/profile/password', payload)
}

// Admin Dashboard & Fleet
export async function fetchAdminDashboard(): Promise<DashboardMetrics> {
  const { data } = await apiClient.get<ApiEnvelope<DashboardMetrics>>('/admin/dashboard')
  return data.data
}

export async function fetchAdminCars(params: Record<string, unknown>): Promise<PaginatedResponse<Car>> {
  const { data } = await apiClient.get<PaginatedResponse<Car>>('/admin/cars', { params })
  return data
}

export async function fetchAdminCar(id: number | string): Promise<Car> {
  const { data } = await apiClient.get<ApiEnvelope<Car>>(`/admin/cars/${id}`)
  return data.data
}

export async function createAdminCar(payload: Record<string, unknown>): Promise<Car> {
  const { data } = await apiClient.post<ApiEnvelope<Car>>('/admin/cars', payload)
  return data.data
}

export async function updateAdminCar(id: number | string, payload: Record<string, unknown>): Promise<Car> {
  const { data } = await apiClient.patch<ApiEnvelope<Car>>(`/admin/cars/${id}`, payload)
  return data.data
}

export async function archiveAdminCar(id: number | string): Promise<Car> {
  const { data } = await apiClient.delete<ApiEnvelope<Car>>(`/admin/cars/${id}`)
  return data.data
}

export async function uploadCarImages(
  carId: number | string,
  formData: FormData,
): Promise<CarImage[]> {
  await ensureCsrfCookie()
  const { data } = await apiClient.post<ApiEnvelope<CarImage[]>>(`/admin/cars/${carId}/images`, formData)
  return data.data
}

export async function updateCarImage(
  carId: number | string,
  imageId: number | string,
  payload: Partial<Pick<CarImage, 'alt_text' | 'sort_order' | 'is_primary'>>,
): Promise<CarImage> {
  const { data } = await apiClient.patch<ApiEnvelope<CarImage>>(`/admin/cars/${carId}/images/${imageId}`, payload)
  return data.data
}

export async function deleteCarImage(carId: number | string, imageId: number | string): Promise<void> {
  await apiClient.delete(`/admin/cars/${carId}/images/${imageId}`)
}

// Admin Taxonomies
export async function fetchAdminCategories(): Promise<Category[]> {
  const { data } = await apiClient.get<ApiEnvelope<Category[]>>('/admin/categories')
  return data.data
}

export async function createAdminCategory(payload: Record<string, unknown>): Promise<Category> {
  const { data } = await apiClient.post<ApiEnvelope<Category>>('/admin/categories', payload)
  return data.data
}

export async function updateAdminCategory(id: number, payload: Record<string, unknown>): Promise<Category> {
  const { data } = await apiClient.patch<ApiEnvelope<Category>>(`/admin/categories/${id}`, payload)
  return data.data
}

export async function deleteAdminCategory(id: number): Promise<void> {
  await apiClient.delete(`/admin/categories/${id}`)
}

export async function fetchAdminOccasions(): Promise<Occasion[]> {
  const { data } = await apiClient.get<ApiEnvelope<Occasion[]>>('/admin/occasions')
  return data.data
}

export async function createAdminOccasion(payload: Record<string, unknown>): Promise<Occasion> {
  const { data } = await apiClient.post<ApiEnvelope<Occasion>>('/admin/occasions', payload)
  return data.data
}

export async function updateAdminOccasion(id: number, payload: Record<string, unknown>): Promise<Occasion> {
  const { data } = await apiClient.patch<ApiEnvelope<Occasion>>(`/admin/occasions/${id}`, payload)
  return data.data
}

export async function deleteAdminOccasion(id: number): Promise<void> {
  await apiClient.delete(`/admin/occasions/${id}`)
}

export async function fetchAdminAmenities(): Promise<Amenity[]> {
  const { data } = await apiClient.get<ApiEnvelope<Amenity[]>>('/admin/amenities')
  return data.data
}

// Admin Drivers
export async function fetchAdminDrivers(params?: { active_only?: boolean }): Promise<Driver[]> {
  const { data } = await apiClient.get<ApiEnvelope<Driver[]>>('/admin/drivers', {
    params: params?.active_only ? { active_only: 1 } : undefined,
  })
  return data.data
}

export async function createAdminDriver(payload: Record<string, unknown> | FormData): Promise<Driver> {
  const { data } = await apiClient.post<ApiEnvelope<Driver>>('/admin/drivers', payload)
  return data.data
}

export async function updateAdminDriver(
  id: number,
  payload: Record<string, unknown> | FormData,
): Promise<Driver> {
  if (payload instanceof FormData) {
    payload.append('_method', 'PATCH')
    const { data } = await apiClient.post<ApiEnvelope<Driver>>(`/admin/drivers/${id}`, payload)
    return data.data
  }
  const { data } = await apiClient.patch<ApiEnvelope<Driver>>(`/admin/drivers/${id}`, payload)
  return data.data
}

export function adminDriverDocumentPath(driverId: number, type: 'license' | 'aadhaar'): string {
  return `/admin/drivers/${driverId}/documents/${type}`
}

export function adminBookingDocumentPath(bookingId: number | string, type: 'aadhaar' | 'driving_license'): string {
  return `/admin/bookings/${bookingId}/documents/${type}`
}

export async function openAdminDocument(apiPath: string, filename = 'document'): Promise<void> {
  const response = await apiClient.get(apiPath, { responseType: 'blob' })
  const contentType =
    typeof response.headers?.['content-type'] === 'string'
      ? response.headers['content-type']
      : 'application/octet-stream'
  const blob = new Blob([response.data], { type: contentType })
  const url = URL.createObjectURL(blob)

  const win = window.open(url, '_blank', 'noopener,noreferrer')
  if (!win) {
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', filename)
    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export async function deleteAdminDriver(id: number): Promise<void> {
  await apiClient.delete(`/admin/drivers/${id}`)
}

// Admin Time Slots
export async function fetchAdminTimeSlots(): Promise<TimeSlot[]> {
  const { data } = await apiClient.get<ApiEnvelope<TimeSlot[]>>('/admin/time-slots')
  return data.data
}

export async function createAdminTimeSlot(payload: Record<string, unknown>): Promise<TimeSlot> {
  const { data } = await apiClient.post<ApiEnvelope<TimeSlot>>('/admin/time-slots', payload)
  return data.data
}

export async function updateAdminTimeSlot(id: number, payload: Record<string, unknown>): Promise<TimeSlot> {
  const { data } = await apiClient.patch<ApiEnvelope<TimeSlot>>(`/admin/time-slots/${id}`, payload)
  return data.data
}

export async function deleteAdminTimeSlot(id: number): Promise<void> {
  await apiClient.delete(`/admin/time-slots/${id}`)
}

export async function createAdminAmenity(payload: { name: string }): Promise<Amenity> {
  const { data } = await apiClient.post<ApiEnvelope<Amenity>>('/admin/amenities', payload)
  return data.data
}

export async function deleteAdminAmenity(id: number): Promise<void> {
  await apiClient.delete(`/admin/amenities/${id}`)
}

// Admin Bookings, Calendar, Blocks
export async function fetchAdminBookings(params: Record<string, unknown>): Promise<PaginatedResponse<AdminBooking>> {
  const { data } = await apiClient.get<PaginatedResponse<AdminBooking>>('/admin/bookings', { params })
  return data
}

export async function fetchAdminBooking(id: number | string): Promise<AdminBooking> {
  const { data } = await apiClient.get<ApiEnvelope<AdminBooking>>(`/admin/bookings/${id}`)
  return data.data
}

export async function confirmAdminBooking(id: number | string, reason?: string): Promise<AdminBooking> {
  const { data } = await apiClient.post<ApiEnvelope<AdminBooking>>(`/admin/bookings/${id}/confirm`, { reason })
  return data.data
}

export async function rejectAdminBooking(id: number | string, reason: string): Promise<AdminBooking> {
  const { data } = await apiClient.post<ApiEnvelope<AdminBooking>>(`/admin/bookings/${id}/reject`, { reason })
  return data.data
}

export async function cancelAdminBooking(id: number | string, reason: string): Promise<AdminBooking> {
  const { data } = await apiClient.post<ApiEnvelope<AdminBooking>>(`/admin/bookings/${id}/cancel`, { reason })
  return data.data
}

export async function completeAdminBooking(id: number | string, reason?: string): Promise<AdminBooking> {
  const { data } = await apiClient.post<ApiEnvelope<AdminBooking>>(`/admin/bookings/${id}/complete`, { reason })
  return data.data
}

export async function fetchAdminCalendar(params: Record<string, unknown>): Promise<CalendarEvent[]> {
  const { data } = await apiClient.get<ApiEnvelope<{ events: CalendarEvent[] }>>('/admin/calendar', { params })
  return data.data.events
}

export async function fetchAdminBlocks(params: Record<string, unknown>): Promise<PaginatedResponse<AvailabilityBlock>> {
  const { data } = await apiClient.get<PaginatedResponse<AvailabilityBlock>>('/admin/blocks', { params })
  return data
}

export async function createAdminBlock(payload: {
  car_id: number
  start_date: string
  end_date: string
  reason: string
}): Promise<AvailabilityBlock> {
  const { data } = await apiClient.post<ApiEnvelope<AvailabilityBlock>>('/admin/blocks', payload)
  return data.data
}

export async function deleteAdminBlock(id: number): Promise<void> {
  await apiClient.delete(`/admin/blocks/${id}`)
}

// Customers, Reports, Enquiries, Settings
export async function fetchAdminCustomers(params: Record<string, unknown>): Promise<PaginatedResponse<CustomerSummary>> {
  const { data } = await apiClient.get<PaginatedResponse<CustomerSummary>>('/admin/customers', { params })
  return data
}

export async function fetchAdminReports(params: Record<string, unknown>): Promise<ReportSummary> {
  const { data } = await apiClient.get<ApiEnvelope<ReportSummary>>('/admin/reports', { params })
  return data.data
}

export async function downloadBookingsCsv(params: Record<string, unknown>): Promise<void> {
  const response = await apiClient.get('/admin/reports/export', {
    params,
    responseType: 'blob',
  })
  const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', `bookings-export-${new Date().toISOString().slice(0, 10)}.csv`)
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export async function fetchAdminEnquiries(params: Record<string, unknown>): Promise<PaginatedResponse<Enquiry>> {
  const { data } = await apiClient.get<PaginatedResponse<Enquiry>>('/admin/enquiries', { params })
  return data
}

export async function updateAdminEnquiry(id: number, status: EnquiryStatus): Promise<Enquiry> {
  const { data } = await apiClient.patch<ApiEnvelope<Enquiry>>(`/admin/enquiries/${id}`, { status })
  return data.data
}

export async function fetchAdminSettings(): Promise<SiteSettings> {
  const { data } = await apiClient.get<ApiEnvelope<SiteSettings>>('/admin/settings')
  return data.data
}

export async function updateAdminSettings(payload: Partial<SiteSettings>): Promise<SiteSettings> {
  const { data } = await apiClient.patch<ApiEnvelope<SiteSettings>>('/admin/settings', payload)
  return data.data
}

// Coupons & Discount Offers
export async function fetchPublicCoupons(): Promise<Coupon[]> {
  const { data } = await apiClient.get<ApiEnvelope<Coupon[]>>('/coupons')
  return data.data
}

export async function fetchAdminCoupons(): Promise<Coupon[]> {
  const { data } = await apiClient.get<ApiEnvelope<Coupon[]>>('/admin/coupons')
  return data.data
}

export async function createAdminCoupon(payload: Record<string, unknown>): Promise<Coupon> {
  const { data } = await apiClient.post<ApiEnvelope<Coupon>>('/admin/coupons', payload)
  return data.data
}

export async function updateAdminCoupon(id: number, payload: Record<string, unknown>): Promise<Coupon> {
  const { data } = await apiClient.patch<ApiEnvelope<Coupon>>(`/admin/coupons/${id}`, payload)
  return data.data
}

export async function deleteAdminCoupon(id: number): Promise<void> {
  await apiClient.delete(`/admin/coupons/${id}`)
}

export async function testAdminWebhook(payload: {
  url?: string
  secret?: string
}): Promise<{ http_status: number; payload: Record<string, unknown> }> {
  const { data } = await apiClient.post<
    ApiEnvelope<{ http_status: number; payload: Record<string, unknown> }>
  >('/admin/settings/test-webhook', payload)
  return data.data
}

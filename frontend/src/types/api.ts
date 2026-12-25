export interface ApiEnvelope<T> {
  data: T
  message: string
}

export interface PaginationMeta {
  current_page: number
  from: number | null
  last_page: number
  per_page: number
  to: number | null
  total: number
}

export interface PaginationLinks {
  first: string | null
  last: string | null
  prev: string | null
  next: string | null
}

export interface PaginatedResponse<T> {
  data: T[]
  message: string
  meta: PaginationMeta
  links: PaginationLinks
}

export interface ApiErrorPayload {
  message: string
  code: string
  errors?: Record<string, string[]>
  data?: unknown
}

export type CarStatus = 'draft' | 'published' | 'archived'
export type BookingStatus = 'pending' | 'confirmed' | 'rejected' | 'cancelled' | 'completed'
export type EnquiryStatus = 'new' | 'read' | 'resolved'

export interface User {
  id: number
  name: string
  email: string
  roles: string[]
  permissions: string[]
}

export interface Category {
  id: number
  name: string
  slug: string
  description: string | null
  is_active: boolean
  cars_count?: number
}

export interface Occasion {
  id: number
  name: string
  slug: string
  description: string | null
  is_active: boolean
  cars_count?: number
}

export interface TimeSlot {
  id: number
  name: string
  hours: number
  slug: string
  is_active: boolean
  sort_order: number
  cars_count?: number
}

export interface CarTimeSlot {
  id: number
  time_slot_id: number
  name: string | null
  slug: string | null
  hours: number
  rate: string | null
  effective_rate: string
}

export interface Driver {
  id: number
  name: string
  experience_years: number
  languages: string | null
  phone?: string | null
  license_number?: string | null
  notes?: string | null
  is_active?: boolean
  has_license_document?: boolean
  has_aadhaar_document?: boolean
  cars_count?: number
}

export interface Amenity {
  id: number
  name: string
}

export interface CarImage {
  id: number
  url: string
  thumbnail_url: string
  alt_text: string
  sort_order: number
  is_primary: boolean
}

export interface CarRate {
  id: number
  occasion_id: number
  occasion_name?: string | null
  occasion_slug?: string | null
  daily_rate: string
}

export interface Car {
  id: number
  category_id: number
  name: string
  slug: string
  make: string
  model: string
  year: number | null
  seats: number
  transmission: 'automatic' | 'manual'
  fuel_type: 'petrol' | 'diesel' | 'hybrid' | 'electric' | 'cng'
  color: string
  description: string | null
  daily_rate: string
  status: CarStatus
  is_featured: boolean
  driver_required: boolean
  driver_id: number | null
  driver?: Driver | null
  archived_at: string | null
  category?: Category
  images?: CarImage[]
  occasions?: Occasion[]
  amenities?: Amenity[]
  rates?: CarRate[]
  time_slots?: CarTimeSlot[]
}

export interface UnavailableWindow {
  kind: 'booking' | 'block'
  date: string
  end_date: string
  start_at: string
  end_at: string
  pickup_time: string | null
  end_time: string | null
  slot_name: string | null
  is_full_day: boolean
}

export interface Coupon {
  id: number
  code: string
  name: string
  description: string | null
  discount_type: 'percent' | 'fixed'
  discount_value: string
  min_subtotal: string
  max_discount: string | null
  usage_limit: number | null
  used_count: number
  starts_at: string | null
  expires_at: string | null
  is_active: boolean
  created_at?: string
  updated_at?: string
}

export interface Quote {
  car_id: number
  occasion_id: number | null
  time_slot_id: number | null
  time_slot_name: string | null
  time_slot_hours: number | null
  start_date: string
  end_date: string
  pickup_time?: string | null
  end_time?: string | null
  start_at?: string | null
  end_at?: string | null
  rental_days: number
  daily_rate: string
  subtotal: string
  gst_percent?: string
  gst_amount?: string
  fees: string
  discount: string
  coupon_id?: number | null
  coupon_code?: string | null
  coupon_name?: string | null
  coupon_error?: string | null
  discount_type?: 'percent' | 'fixed' | null
  discount_value?: string | null
  total: string
  currency: string
  is_available?: boolean
}

export interface PublicBookingConfirmation {
  reference: string
  status: BookingStatus
  car_name: string | null
  driver_required?: boolean
  driver_name?: string | null
  occasion_name: string | null
  pickup_address?: string
  pickup_map_url?: string | null
  has_aadhaar_document?: boolean
  has_driving_license_document?: boolean
  time_slot_id?: number | null
  time_slot_name?: string | null
  time_slot_hours?: number | null
  start_date: string
  end_date: string
  pickup_time?: string | null
  end_time?: string | null
  start_at?: string | null
  end_at?: string | null
  rental_days: number
  daily_rate_snapshot: string
  subtotal: string
  gst_percent_snapshot?: string
  gst_amount?: string
  fees: string
  discount: string
  coupon_code_snapshot?: string | null
  total: string
  currency: string
}

export interface BookingHistoryItem {
  id: number
  from_status: BookingStatus | null
  to_status: BookingStatus
  changed_by: { id: number; name: string } | null
  reason: string | null
  created_at: string
}

export interface AdminBooking {
  id: number
  reference: string
  car_id: number
  occasion_id: number | null
  time_slot_id?: number | null
  slot_name_snapshot?: string | null
  slot_hours_snapshot?: number | null
  car?: {
    id: number
    name: string
    slug: string
    make: string
    model: string
    driver_required?: boolean
    driver?: { id: number; name: string; phone: string | null } | null
  }
  occasion?: { id: number; name: string; slug: string } | null
  customer_name: string
  email: string
  phone: string
  start_date: string
  end_date: string
  pickup_time?: string | null
  end_time?: string | null
  start_at?: string | null
  end_at?: string | null
  pickup_address: string
  pickup_map_url?: string | null
  has_aadhaar_document?: boolean
  has_driving_license_document?: boolean
  dropoff_address: string | null
  notes: string | null
  status: BookingStatus
  daily_rate_snapshot: string
  rental_days: number
  subtotal: string
  gst_percent_snapshot?: string
  gst_amount?: string
  fees: string
  discount: string
  total: string
  currency: string
  confirmed_at: string | null
  created_at: string
  updated_at: string
  histories?: BookingHistoryItem[]
}

export interface CalendarEvent {
  id: string
  kind: 'booking' | 'block'
  entity_id: number
  reference: string | null
  status: BookingStatus | 'blocked'
  car_id: number
  car_name: string | null
  customer_name: string | null
  occasion_name: string | null
  reason?: string | null
  title: string
  start: string
  end: string
  start_date: string
  end_date: string
}

export interface AvailabilityBlock {
  id: number
  car_id: number
  car?: { id: number; name: string; slug: string }
  start_date: string
  end_date: string
  reason: string
  created_by?: { id: number; name: string } | null
  created_at: string
}

export interface CustomerSummary {
  customer_name: string
  email: string
  phone: string
  bookings_count: number
  confirmed_count: number
  confirmed_total: string
  latest_rental_date: string
  last_booking_at: string
}

export interface DashboardMetrics {
  counts: {
    total_cars: number
    published_cars: number
    pending_bookings: number
    confirmed_bookings: number
    upcoming_pickups: number
    new_enquiries: number
  }
  estimated_confirmed_value_month: string
  currency: string
  upcoming_pickups: AdminBooking[]
  recent_pending: AdminBooking[]
}

export interface ReportSummary {
  period: { from: string; to: string; days: number }
  total_bookings: number
  confirmed_booking_value: string
  currency: string
  note: string
  status_breakdown: Record<string, { count: number; total_value: string }>
  utilization: Array<{
    car_id: number
    car_name: string
    booked_days: number
    window_days: number
    utilization_percent: number
  }>
}

export interface Enquiry {
  id: number
  name: string
  email: string
  phone: string | null
  message: string
  status: EnquiryStatus
  created_at: string
  updated_at: string
}

export interface SiteSettings {
  business_name: string
  business_tagline: string
  contact_phone: string
  contact_email: string
  whatsapp_number: string
  business_address: string
  timezone: string
  currency: string
  max_rental_days: number
  allow_international_phone: boolean
  gst_percent?: number
  whatsapp_lead_webhook_enabled?: boolean
  whatsapp_lead_webhook_url?: string
  whatsapp_lead_webhook_secret?: string
  hero_title: string
  hero_subtitle: string
  about_content: string
  privacy_content: string
  terms_content: string
}

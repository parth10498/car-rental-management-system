import { z } from 'zod'

const indianPhoneRegex = /^(\+91[\s-]?)?[6-9]\d{9}$|^0[6-9]\d{9}$|^91[6-9]\d{9}$/

export const guestBookingSchema = z
  .object({
    occasion_id: z.coerce.number().int().positive('Please select an occasion'),
    time_slot_id: z.union([z.coerce.number().int().positive(), z.literal(''), z.null()]).optional(),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid start date'),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid end date'),
    pickup_time: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Select a valid pickup time')
      .optional()
      .or(z.literal('')),
    customer_name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    email: z.string().trim().email('Enter a valid email address').max(254),
    phone: z
      .string()
      .trim()
      .refine((val) => indianPhoneRegex.test(val.replace(/[\s\-()]/g, '')), {
        message: 'Enter a valid 10-digit Indian mobile number (+91)',
      }),
    pickup_address: z.string().trim().min(5, 'Enter pickup location (min 5 chars)').max(500),
    pickup_map_url: z
      .string()
      .trim()
      .max(500)
      .refine((v) => !v || /^https?:\/\//i.test(v), 'Enter a valid Google Maps link starting with http:// or https://')
      .optional()
      .or(z.literal('')),
    dropoff_address: z.string().trim().max(500).optional().or(z.literal('')),
    notes: z.string().trim().max(1000).optional().or(z.literal('')),
    accept_terms: z.boolean().refine((v) => v === true, {
      message: 'You must accept the privacy policy and booking terms',
    }),
  })
  .refine((data) => data.end_date >= data.start_date, {
    message: 'End date must be on or after start date',
    path: ['end_date'],
  })

export type GuestBookingFormValues = z.infer<typeof guestBookingSchema>

export const contactEnquirySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Enter a valid email address').max(254),
  phone: z
    .string()
    .trim()
    .optional()
    .or(z.literal(''))
    .refine((val) => !val || indianPhoneRegex.test(val.replace(/[\s\-()]/g, '')), {
      message: 'Enter a valid 10-digit Indian mobile number (+91)',
    }),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(1000),
})

export type ContactEnquiryFormValues = z.infer<typeof contactEnquirySchema>

export const adminLoginSchema = z.object({
  email: z.string().trim().email('Enter a valid admin email').max(254),
  password: z.string().min(6, 'Password is required').max(128),
  remember: z.boolean().optional(),
})

export type AdminLoginFormValues = z.infer<typeof adminLoginSchema>

export const driverSchema = z.object({
  name: z.string().trim().min(2, 'Driver name is required').max(120),
  phone: z.string().trim().min(6, 'Phone number is required').max(32),
  license_number: z.string().trim().max(64).optional().or(z.literal('')),
  experience_years: z.coerce.number().int().min(0, 'Must be 0 or greater').max(60),
  languages: z.string().trim().max(150).optional().or(z.literal('')),
  notes: z.string().trim().max(500).optional().or(z.literal('')),
  is_active: z.boolean().default(true),
})

export type DriverFormValues = z.infer<typeof driverSchema>

export const timeSlotSchema = z.object({
  name: z.string().trim().min(2, 'Slot label is required (e.g. 6 Hours)').max(80),
  hours: z.coerce.number().int().min(1, 'Minimum 1 hour').max(720, 'Maximum 720 hours'),
  slug: z.string().trim().max(100).optional().or(z.literal('')),
  sort_order: z.coerce.number().int().min(0).max(10000).default(0),
  is_active: z.boolean().default(true),
})

export type TimeSlotFormValues = z.infer<typeof timeSlotSchema>

export const adminCarSchema = z
  .object({
    category_id: z.coerce.number().int().positive('Category is required'),
    name: z.string().trim().min(2, 'Name is required').max(150),
    slug: z.string().trim().max(170).optional().or(z.literal('')),
    make: z.string().trim().min(2, 'Make is required').max(80),
    model: z.string().trim().min(1, 'Model is required').max(80),
    year: z.union([z.coerce.number().int().min(1920).max(2035), z.literal(''), z.null()]).optional(),
    seats: z.coerce.number().int().min(1, 'Seats must be at least 1').max(30),
    transmission: z.enum(['automatic', 'manual']),
    fuel_type: z.enum(['petrol', 'diesel', 'hybrid', 'electric', 'cng']),
    color: z.string().trim().min(2, 'Color is required').max(60),
    description: z.string().trim().max(4000).optional().or(z.literal('')),
    daily_rate: z.coerce.number().min(0, 'Daily rate must be non-negative'),
    status: z.enum(['draft', 'published', 'archived']),
    is_featured: z.boolean().optional(),
    driver_required: z.boolean().default(true),
    driver_id: z.union([z.coerce.number().int().positive(), z.literal(''), z.null()]).optional(),
  })
  .superRefine((values, ctx) => {
    if (values.driver_required && (!values.driver_id || Number(values.driver_id) <= 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['driver_id'],
        message: 'Select a driver when driver is mandatory for this vehicle',
      })
    }
  })

export type AdminCarFormValues = z.infer<typeof adminCarSchema>

export const availabilityBlockSchema = z
  .object({
    car_id: z.coerce.number().int().positive('Select a vehicle'),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date is required'),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'End date is required'),
    reason: z.string().trim().min(3, 'Reason is required (min 3 chars)').max(500),
  })
  .refine((data) => data.end_date >= data.start_date, {
    message: 'End date must be on or after start date',
    path: ['end_date'],
  })

export type AvailabilityBlockFormValues = z.infer<typeof availabilityBlockSchema>

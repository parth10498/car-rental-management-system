import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, CalendarX2, FileText, Info, MapPin, ShieldCheck, UserCheck } from 'lucide-react'
import { calculateCarQuote, fetchCarAvailability, fetchPublicCar, submitGuestBooking } from '../../api/endpoints'
import { extractApiError } from '../../api/client'
import { queryKeys } from '../../api/queryKeys'
import { PageMeta } from '../../components/PageMeta'
import { FleetImage } from '../../components/FleetImage'
import { ErrorState } from '../../components/StateFeedback'
import { useToast } from '../../components/ToastContext'
import { useSiteSettings } from '../../hooks/useSiteSettings'
import { guestBookingSchema, type GuestBookingFormValues } from '../../schemas/forms'
import type { Quote } from '../../types/api'
import {
  PICKUP_TIME_OPTIONS,
  addDaysToYmd,
  computeSlotWindow,
  formatCurrency,
  formatReadableDate,
  formatTime12h,
  todayBusinessDate,
} from '../../utils/format'

export function BookCarPage() {
  const { slug = '' } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { notify } = useToast()
  const { data: settings } = useSiteSettings()
  const today = todayBusinessDate(settings?.timezone || 'Asia/Kolkata')

  const [quote, setQuote] = useState<Quote | null>(null)
  const [couponInput, setCouponInput] = useState<string>(searchParams.get('coupon_code')?.toUpperCase() || '')
  const [appliedCouponCode, setAppliedCouponCode] = useState<string>(searchParams.get('coupon_code')?.toUpperCase() || '')
  const [quoteLoading, setQuoteLoading] = useState(false)
  const [locating, setLocating] = useState(false)
  const [aadhaarFile, setAadhaarFile] = useState<File | null>(null)
  const [licenseFile, setLicenseFile] = useState<File | null>(null)
  const [documentError, setDocumentError] = useState<string | null>(null)
  const [serverAlert, setServerAlert] = useState<string | null>(null)
  const [quoteChangedPrompt, setQuoteChangedPrompt] = useState<Quote | null>(null)

  const idempotencyKeyRef = useRef<string>(
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  )

  const carQuery = useQuery({
    queryKey: queryKeys.publicCar(slug),
    queryFn: () => fetchPublicCar(slug),
    enabled: Boolean(slug),
  })

  const availEnd = addDaysToYmd(today, 120)
  const availabilityQuery = useQuery({
    queryKey: queryKeys.carAvailability(slug, today, availEnd),
    queryFn: ({ signal }) => fetchCarAvailability(slug, today, availEnd, signal),
    enabled: Boolean(slug),
  })

  const car = carQuery.data

  const initialStart = searchParams.get('start_date') || addDaysToYmd(today, 2)
  const initialEnd = searchParams.get('end_date') || addDaysToYmd(today, 3)
  const initialOccasionId = Number(searchParams.get('occasion_id') || 0)
  const initialTimeSlotId = Number(searchParams.get('time_slot_id') || 0)
  const initialPickupTime = searchParams.get('pickup_time') || '10:00'

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<GuestBookingFormValues>({
    resolver: zodResolver(guestBookingSchema) as never,
    defaultValues: {
      occasion_id: initialOccasionId || 0,
      time_slot_id: initialTimeSlotId || '',
      start_date: initialStart,
      end_date: initialEnd,
      pickup_time: initialPickupTime,
      customer_name: '',
      email: '',
      phone: '',
      pickup_address: '',
      pickup_map_url: '',
      dropoff_address: '',
      notes: '',
      accept_terms: false,
    },
  })

  useEffect(() => {
    if (car && car.occasions?.length && !watch('occasion_id')) {
      setValue('occasion_id', car.occasions[0].id)
    }
    if (car && car.time_slots?.length && !watch('time_slot_id')) {
      const preferred = car.time_slots.find((s) => s.hours === 24) ?? car.time_slots[0]
      if (preferred) {
        setValue('time_slot_id', preferred.time_slot_id)
      }
    }
  }, [car, setValue, watch])

  const startDate = watch('start_date')
  const endDate = watch('end_date')
  const occasionId = watch('occasion_id')
  const timeSlotId = watch('time_slot_id')
  const pickupTime = watch('pickup_time') || '10:00'
  const pickupAddress = watch('pickup_address')

  const activeSlot = useMemo(
    () => (car?.time_slots ?? []).find((s) => String(s.time_slot_id) === String(timeSlotId)) ?? null,
    [car?.time_slots, timeSlotId],
  )
  const computedTripEnd = activeSlot && startDate ? computeSlotWindow(startDate, pickupTime, activeSlot.hours) : null
  const effectiveEndDate = computedTripEnd?.endDate || endDate

  useEffect(() => {
    if (!computedTripEnd?.endDate) return
    if (endDate !== computedTripEnd.endDate) {
      setValue('end_date', computedTripEnd.endDate)
    }
  }, [computedTripEnd?.endDate, endDate, setValue])

  // Regenerate idempotency key if user alters core booking inputs after a conflict
  const resetIdempotencyKey = () => {
    idempotencyKeyRef.current =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  }

  // Check overlap against unavailable dates locally for instant feedback
  const overlappingDates = useMemo(() => {
    const blocked = new Set(availabilityQuery.data?.unavailable_dates ?? [])
    if (!startDate || !endDate || endDate < startDate) return []
    const hits: string[] = []
    let cursor = startDate
    let guard = 0
    while (cursor <= endDate && guard < 95) {
      if (blocked.has(cursor)) hits.push(cursor)
      cursor = addDaysToYmd(cursor, 1)
      guard++
    }
    return hits
  }, [availabilityQuery.data?.unavailable_dates, startDate, endDate])

  const busyWindowsOnDates = useMemo(() => {
    const windows = availabilityQuery.data?.unavailable_windows ?? []
    if (!startDate || !endDate) return []
    return windows.filter((w) => w.date <= endDate && w.end_date >= startDate)
  }, [availabilityQuery.data?.unavailable_windows, startDate, endDate])

  useEffect(() => {
    if (!car || !startDate || !effectiveEndDate || effectiveEndDate < startDate) return
    const controller = new AbortController()
    setQuoteLoading(true)
    setServerAlert(null)

    calculateCarQuote(
      car.slug,
      {
        start_date: startDate,
        end_date: effectiveEndDate,
        occasion_id: occasionId ? Number(occasionId) : null,
        time_slot_id: timeSlotId ? Number(timeSlotId) : null,
        pickup_time: pickupTime,
        coupon_code: appliedCouponCode || null,
      },
      controller.signal,
    )
      .then((res) => {
        setQuote(res)
        setQuoteChangedPrompt(null)
      })
      .catch((err) => {
        if (controller.signal.aborted) return
        setQuote(null)
        const parsed = extractApiError(err)
        setServerAlert(parsed.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setQuoteLoading(false)
      })

    return () => controller.abort()
  }, [car, startDate, effectiveEndDate, occasionId, timeSlotId, pickupTime, appliedCouponCode])

  const onSubmit = async (values: GuestBookingFormValues) => {
    if (!car) return
    setServerAlert(null)
    setDocumentError(null)

    if (!car.driver_required && !licenseFile) {
      const msg = 'Driving license image is required when booking a vehicle without a driver.'
      setDocumentError(msg)
      notify(msg, 'error')
      return
    }

    try {
      const formData = new FormData()
      formData.append('car_id', String(car.id))
      formData.append('occasion_id', String(Number(values.occasion_id)))
      if (values.time_slot_id) formData.append('time_slot_id', String(Number(values.time_slot_id)))
      formData.append('start_date', values.start_date)
      formData.append('end_date', values.end_date)
      if (values.pickup_time) formData.append('pickup_time', values.pickup_time)
      if (appliedCouponCode && !quote?.coupon_error) formData.append('coupon_code', appliedCouponCode)
      formData.append('customer_name', values.customer_name)
      formData.append('email', values.email)
      formData.append('phone', values.phone)
      formData.append('pickup_address', values.pickup_address)
      if (values.pickup_map_url) formData.append('pickup_map_url', values.pickup_map_url)
      if (values.dropoff_address) formData.append('dropoff_address', values.dropoff_address)
      if (values.notes) formData.append('notes', values.notes)
      if (quote?.total !== undefined && quote?.total !== null) formData.append('accepted_total', quote.total)
      formData.append('accept_terms', values.accept_terms ? '1' : '0')
      if (aadhaarFile) formData.append('aadhaar_document', aadhaarFile)
      if (licenseFile) formData.append('driving_license_document', licenseFile)

      const res = await submitGuestBooking(formData, idempotencyKeyRef.current)
      notify('Booking request submitted!', 'success')
      navigate('/booking/success', {
        replace: true,
        state: { confirmation: res.data, message: res.message },
      })
    } catch (err) {
      const apiErr = extractApiError(err)

      if (apiErr.code === 'QUOTE_CHANGED') {
        const nextQuote = (apiErr.data as { quote?: Quote } | undefined)?.quote
        if (nextQuote) {
          setQuote(nextQuote)
          setQuoteChangedPrompt(nextQuote)
          resetIdempotencyKey()
        }
        setServerAlert(apiErr.message)
        return
      }

      if (apiErr.code === 'DATE_CONFLICT') {
        availabilityQuery.refetch()
        resetIdempotencyKey()
        setServerAlert(apiErr.message)
        return
      }

      if (apiErr.code === 'IDEMPOTENCY_CONFLICT') {
        resetIdempotencyKey()
        setServerAlert('Your booking form was modified; please review and click Submit again.')
        return
      }

      if (apiErr.errors) {
        Object.entries(apiErr.errors).forEach(([field, msgs]) => {
          if (field in values) {
            setError(field as keyof GuestBookingFormValues, { message: msgs[0] })
          }
        })
      }

      setServerAlert(apiErr.message)
    }
  }

  if (carQuery.isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="h-96 animate-pulse rounded-2xl bg-stone-200" />
      </div>
    )
  }

  if (carQuery.isError || !car) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <ErrorState message="Vehicle not found or unavailable for booking." onRetry={() => carQuery.refetch()} />
      </div>
    )
  }

  const primaryImage = car.images?.find((img) => img.is_primary) ?? car.images?.[0]

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <PageMeta
        title={`Book ${car.name} — ${settings?.business_name || 'RoyalDrive Rentals'}`}
        description={`Submit a booking request for ${car.name}.`}
      />

      <div className="mb-6">
        <Link to={`/cars/${car.slug}`} className="text-sm font-medium text-amber-800 hover:text-amber-700">
          &larr; Back to {car.name}
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-bold text-stone-900">Request a Booking</h1>
        <p className="mt-1 text-sm text-stone-600">
          Complete your itinerary below. Submitting a request does not reserve dates until confirmed by our dispatch team.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-6 rounded-xl border border-rd-border bg-rd-card p-6 lg:col-span-7"
        >
          {serverAlert && (
            <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div className="flex-1">
                <p className="font-medium">{serverAlert}</p>
                {quoteChangedPrompt && (
                  <p className="mt-1 text-xs">
                    Updated total: <strong>{formatCurrency(quoteChangedPrompt.total, quoteChangedPrompt.currency)}</strong>. Click Submit again to accept this updated quote.
                  </p>
                )}
              </div>
            </div>
          )}

          {busyWindowsOnDates.length > 0 && (
            <div role="status" className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
              <CalendarX2 className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div>
                <p className="font-semibold">
                  {quote?.is_available === false
                    ? 'Selected time window conflicts with an existing booking'
                    : 'Busy fleet hours on selected dates'}
                </p>
                <ul className="mt-1 space-y-0.5 text-xs">
                  {busyWindowsOnDates.map((w, idx) => (
                    <li key={`${w.date}-${idx}`}>
                      {formatReadableDate(w.date)}:{' '}
                      <strong>
                        {w.is_full_day || !w.pickup_time || !w.end_time
                          ? w.slot_name || 'All Day Unavailable'
                          : `${formatTime12h(w.pickup_time)} – ${formatTime12h(w.end_time)} (${w.slot_name || 'Booked'})`}
                      </strong>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {overlappingDates.length > 0 && busyWindowsOnDates.length === 0 && (
            <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
              <CalendarX2 className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div>
                <p className="font-semibold">Selected dates are unavailable</p>
                <p className="mt-0.5 text-xs">
                  Booked/blocked on: {overlappingDates.map(formatReadableDate).join(', ')}. Please choose alternate dates.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="book-occasion" className="block text-sm font-medium text-stone-800">
                Occasion <span className="text-rose-600">*</span>
              </label>
              <select
                id="book-occasion"
                {...register('occasion_id', { onChange: resetIdempotencyKey })}
                className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
              >
                <option value="">Select an occasion...</option>
                {(car.occasions ?? []).map((occ) => (
                  <option key={occ.id} value={occ.id}>
                    {occ.name}
                  </option>
                ))}
              </select>
              {errors.occasion_id && <p className="mt-1 text-xs text-rose-600">{errors.occasion_id.message}</p>}
            </div>

            {(car.time_slots?.length ?? 0) > 0 && (
              <div className="sm:col-span-2">
                <label htmlFor="book-time-slot" className="block text-sm font-medium text-stone-800">
                  Time Slot Package
                </label>
                <select
                  id="book-time-slot"
                  {...register('time_slot_id', {
                    onChange: (e) => {
                      resetIdempotencyKey()
                      const chosen = (car.time_slots ?? []).find((s) => String(s.time_slot_id) === e.target.value)
                      if (chosen && chosen.hours < 24 && startDate) {
                        setValue('end_date', startDate)
                      }
                    },
                  })}
                  className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
                >
                  <option value="">Standard Daily Rate</option>
                  {car.time_slots!.map((slot) => (
                    <option key={slot.time_slot_id} value={slot.time_slot_id}>
                      {slot.name} ({slot.hours} hrs) — {formatCurrency(slot.effective_rate)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="sm:col-span-2">
              <label htmlFor="book-pickup-time" className="block text-sm font-medium text-stone-800">
                Pickup Time <span className="text-rose-600">*</span>
              </label>
              <select
                id="book-pickup-time"
                {...register('pickup_time', { onChange: resetIdempotencyKey })}
                className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
              >
                {PICKUP_TIME_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {activeSlot && computedTripEnd?.endTime && (
                <p className="mt-1 text-xs text-stone-600">
                  Fleet reserved window:{' '}
                  <strong className="text-stone-900">
                    {formatReadableDate(startDate)}, {formatTime12h(pickupTime)} &rarr;{' '}
                    {formatReadableDate(computedTripEnd.endDate)}, {formatTime12h(computedTripEnd.endTime)}
                  </strong>
                </p>
              )}
              {errors.pickup_time && <p className="mt-1 text-xs text-rose-600">{errors.pickup_time.message}</p>}
            </div>

            <div>
              <label htmlFor="book-start-date" className="block text-sm font-medium text-stone-800">
                Start Date <span className="text-rose-600">*</span>
              </label>
              <input
                id="book-start-date"
                type="date"
                min={today}
                {...register('start_date', {
                  onChange: (e) => {
                    resetIdempotencyKey()
                    if (endDate < e.target.value) setValue('end_date', e.target.value)
                  },
                })}
                className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
              />
              {errors.start_date && <p className="mt-1 text-xs text-rose-600">{errors.start_date.message}</p>}
            </div>

            <div>
              <label htmlFor="book-end-date" className="block text-sm font-medium text-stone-800">
                End Date <span className="text-rose-600">*</span>
              </label>
              <input
                id="book-end-date"
                type="date"
                min={startDate || today}
                readOnly={Boolean(activeSlot)}
                {...register('end_date', { onChange: resetIdempotencyKey })}
                className={`mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-600 focus:outline-none ${
                  activeSlot ? 'bg-stone-50 text-stone-700' : ''
                }`}
              />
              {activeSlot && (
                <p className="mt-1 text-xs text-stone-500">
                  Auto-set from {activeSlot.name} slot (billed as 1 package, not 2 days).
                </p>
              )}
              {errors.end_date && <p className="mt-1 text-xs text-rose-600">{errors.end_date.message}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-stone-100 pt-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="book-name" className="block text-sm font-medium text-stone-800">
                Full Name <span className="text-rose-600">*</span>
              </label>
              <input
                id="book-name"
                type="text"
                autoComplete="name"
                {...register('customer_name')}
                placeholder="e.g. Aarav Patel"
                className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
              />
              {errors.customer_name && <p className="mt-1 text-xs text-rose-600">{errors.customer_name.message}</p>}
            </div>

            <div>
              <label htmlFor="book-email" className="block text-sm font-medium text-stone-800">
                Email Address <span className="text-rose-600">*</span>
              </label>
              <input
                id="book-email"
                type="email"
                autoComplete="email"
                {...register('email')}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
              />
              {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
            </div>

            <div>
              <label htmlFor="book-phone" className="block text-sm font-medium text-stone-800">
                Mobile Number (+91) <span className="text-rose-600">*</span>
              </label>
              <input
                id="book-phone"
                type="tel"
                autoComplete="tel"
                {...register('phone')}
                placeholder="9876543210"
                className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
              />
              {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>}
            </div>

            <div className="sm:col-span-2 space-y-3">
              {car.driver_required ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <UserCheck className="h-4 w-4 text-amber-700" />
                      Customer Pickup Location for Driver
                    </span>
                    <button
                      type="button"
                      disabled={locating}
                      onClick={() => {
                        if (!navigator.geolocation) {
                          notify('Browser location is not available. Please type address or paste map link.', 'error')
                          return
                        }
                        setLocating(true)
                        navigator.geolocation.getCurrentPosition(
                          (pos) => {
                            const url = `https://www.google.com/maps?q=${pos.coords.latitude.toFixed(6)},${pos.coords.longitude.toFixed(6)}`
                            setValue('pickup_map_url', url, { shouldValidate: true })
                            setLocating(false)
                            notify('GPS location pin attached for driver.', 'success')
                          },
                          () => {
                            setLocating(false)
                            notify('Could not read GPS location. Enter your address manually below.', 'error')
                          },
                          { enableHighAccuracy: true, timeout: 8000 },
                        )
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                    >
                      <MapPin className="h-3 w-3" />
                      {locating ? 'Locating...' : 'Use Current GPS Pin'}
                    </button>
                  </div>
                  <p className="mt-1 text-stone-700">
                    {car.driver
                      ? `Assigned driver ${car.driver.name} will come pick you up at this customer location.`
                      : 'Our assigned driver will come pick you up at the customer location you provide below.'}
                  </p>
                </div>
              ) : (
                settings?.business_address && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs text-stone-700">
                    <span>Self-drive showroom pickup: {settings.business_address}</span>
                    <button
                      type="button"
                      onClick={() => setValue('pickup_address', settings.business_address, { shouldValidate: true })}
                      className="font-semibold text-amber-800 underline hover:text-amber-900"
                    >
                      Use Showroom Address
                    </button>
                  </div>
                )
              )}

              <div>
                <label htmlFor="book-pickup" className="block text-sm font-medium text-stone-800">
                  {car.driver_required ? 'Customer Pickup Location / Address' : 'Pickup Address / Venue'}{' '}
                  <span className="text-rose-600">*</span>
                </label>
                <input
                  id="book-pickup"
                  type="text"
                  {...register('pickup_address')}
                  placeholder={
                    car.driver_required
                      ? 'House/flat, street, hotel, or ceremony venue where driver should pick you up'
                      : 'Hotel, residence, or showroom pickup'
                  }
                  className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
                />
                {errors.pickup_address && <p className="mt-1 text-xs text-rose-600">{errors.pickup_address.message}</p>}
              </div>

              <div>
                <label htmlFor="book-pickup-map" className="block text-sm font-medium text-stone-800">
                  Pickup Google Maps Link (optional — helps driver reach exact gate/pin)
                </label>
                <input
                  id="book-pickup-map"
                  type="url"
                  {...register('pickup_map_url')}
                  placeholder="https://maps.google.com/?q=21.1702,72.8311"
                  className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
                />
                {errors.pickup_map_url && <p className="mt-1 text-xs text-rose-600">{errors.pickup_map_url.message}</p>}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="book-dropoff" className="block text-sm font-medium text-stone-800">
                Drop-off Address (optional)
              </label>
              <input
                id="book-dropoff"
                type="text"
                {...register('dropoff_address')}
                placeholder="Same as pickup or destination venue"
                className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
              />
              {errors.dropoff_address && <p className="mt-1 text-xs text-rose-600">{errors.dropoff_address.message}</p>}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="book-notes" className="block text-sm font-medium text-stone-800">
                Special Instructions / Notes
              </label>
              <textarea
                id="book-notes"
                rows={3}
                {...register('notes')}
                placeholder="Reporting time, ribbon preferences, or event schedule"
                className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
              />
              {errors.notes && <p className="mt-1 text-xs text-rose-600">{errors.notes.message}</p>}
            </div>

            {/* Customer KYC Documents (Aadhaar Card / Driving License) */}
            <div className="sm:col-span-2 rounded-xl border border-stone-200 bg-stone-50/70 p-4 space-y-3">
              <div className="flex items-start gap-2">
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  <h2 className="text-sm font-semibold text-stone-900">
                    Customer Verification Documents (Aadhaar Card / Driving License)
                  </h2>
                  <p className="mt-0.5 text-xs text-stone-600">
                    {car.driver_required
                      ? 'Upload customer Aadhaar Card or Driving License image (JPEG, PNG, WebP, or PDF, max 5 MB).'
                      : 'Self-drive booking without a driver: Customer Driving License image is required; Aadhaar Card is optional.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="book-license-doc" className="block text-xs font-semibold text-stone-800">
                    Driving License Image {!car.driver_required && <span className="text-rose-600">*</span>}
                  </label>
                  <input
                    id="book-license-doc"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) => {
                      setLicenseFile(e.target.files?.[0] ?? null)
                      setDocumentError(null)
                      resetIdempotencyKey()
                    }}
                    className="mt-1 block w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs text-stone-700 file:mr-2.5 file:rounded-md file:border-0 file:bg-stone-900 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:bg-amber-700"
                  />
                  {licenseFile && (
                    <p className="mt-1 text-[11px] font-medium text-emerald-700">Selected: {licenseFile.name}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="book-aadhaar-doc" className="block text-xs font-semibold text-stone-800">
                    Aadhaar Card Image {car.driver_required ? '(or License above)' : '(optional)'}
                  </label>
                  <input
                    id="book-aadhaar-doc"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) => {
                      setAadhaarFile(e.target.files?.[0] ?? null)
                      setDocumentError(null)
                      resetIdempotencyKey()
                    }}
                    className="mt-1 block w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs text-stone-700 file:mr-2.5 file:rounded-md file:border-0 file:bg-stone-900 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:bg-amber-700"
                  />
                  {aadhaarFile && (
                    <p className="mt-1 text-[11px] font-medium text-emerald-700">Selected: {aadhaarFile.name}</p>
                  )}
                </div>
              </div>

              {documentError && (
                <p role="alert" className="text-xs font-medium text-rose-600">
                  {documentError}
                </p>
              )}
            </div>
          </div>

          <div className="border-t border-stone-100 pt-4">
            <label className="flex items-start gap-2.5 text-sm text-stone-700">
              <input
                type="checkbox"
                {...register('accept_terms')}
                className="mt-1 h-4 w-4 rounded border-stone-300 text-amber-700 focus:ring-amber-600"
              />
              <span>
                I acknowledge that submitting this request does not confirm vehicle allocation until verified by{' '}
                {settings?.business_name || 'RoyalDrive Rentals'}, and I accept the{' '}
                <Link to="/terms" className="font-medium text-amber-800 underline">
                  Terms
                </Link>{' '}
                and{' '}
                <Link to="/privacy" className="font-medium text-amber-800 underline">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
            {errors.accept_terms && <p className="mt-1 text-xs text-rose-600">{errors.accept_terms.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting || quoteLoading || overlappingDates.length > 0 || quote?.is_available === false}
            className="w-full cursor-pointer rounded-sm bg-rd-primary px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-rd-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? 'Submitting Booking Request...' : 'Submit Booking Request'}
          </button>
        </form>

        {/* Summary Card */}
        <aside className="lg:col-span-5">
          <div className="rd-sticky-shadow sticky top-24 rounded-xl border border-rd-border bg-rd-card p-6">
            <div className="flex items-center gap-4 border-b border-rd-surface-mid pb-4">
              {primaryImage && (
                <FleetImage
                  src={primaryImage.thumbnail_url || primaryImage.url}
                  alt={primaryImage.alt_text}
                  className="h-16 w-24 shrink-0 rounded-lg"
                />
              )}
              <div>
                <h2 className="font-serif text-lg font-semibold text-rd-ink">{car.name}</h2>
                <p className="text-xs text-rd-muted">
                  {car.make} {car.model} · {car.seats} seats
                </p>
              </div>
            </div>

            {car.driver_required && (
              <div className="mt-4 rounded-xl border border-[#BBDCD8] bg-rd-tertiary-soft p-3 text-xs text-rd-tertiary">
                <div className="flex items-center gap-1.5 font-semibold">
                  <UserCheck className="h-4 w-4 text-rd-tertiary" />
                  <span>With Driver (Mandatory by Admin)</span>
                </div>
                <p className="mt-1 text-rd-ink/80">
                  {car.driver
                    ? `Assigned Driver: ${car.driver.name} (${car.driver.experience_years} yrs exp${car.driver.languages ? ` · ${car.driver.languages}` : ''}).`
                    : 'A dedicated driver is required and included with this fleet vehicle.'}
                </p>
              </div>
            )}

            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between text-rd-muted">
                <span>Dates (Inclusive)</span>
                <span className="font-medium text-rd-ink">
                  {formatReadableDate(startDate)} – {formatReadableDate(endDate)}
                </span>
              </div>
              {pickupTime && (
                <div className="flex justify-between text-rd-muted">
                  <span>Trip Hours</span>
                  <span className="font-mono text-xs font-medium tabular-nums text-rd-ink">
                    {formatTime12h(pickupTime)}
                    {quote?.end_time ? ` – ${formatTime12h(quote.end_time)}` : ''}
                  </span>
                </div>
              )}
              {pickupAddress?.trim() && (
                <div className="flex justify-between gap-4 text-rd-muted">
                  <span className="shrink-0">Pickup Location</span>
                  <span className="line-clamp-2 text-right font-medium text-rd-ink">{pickupAddress}</span>
                </div>
              )}

              {quoteLoading ? (
                <div className="h-16 animate-pulse rounded-lg bg-rd-surface-mid" />
              ) : quote ? (
                <>
                  {quote.time_slot_name && (
                    <div className="flex justify-between text-rd-muted">
                      <span>Time Slot Package</span>
                      <span className="font-medium text-rd-ink">{quote.time_slot_name}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-rd-muted">
                    <span>{quote.time_slot_name ? 'Package Rate' : 'Daily Rate'}</span>
                    <span className="font-mono font-medium tabular-nums text-rd-ink">
                      {formatCurrency(quote.daily_rate, quote.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-rd-muted">
                    <span>Rental Duration</span>
                    <span className="font-medium text-rd-ink">
                      {quote.time_slot_name && quote.rental_days === 1
                        ? `1 package (${quote.time_slot_name})`
                        : `${quote.rental_days} day(s)`}
                    </span>
                  </div>
                  <div className="flex justify-between text-rd-muted">
                    <span>Subtotal</span>
                    <span className="font-mono font-medium tabular-nums text-rd-ink">
                      {formatCurrency(quote.subtotal, quote.currency)}
                    </span>
                  </div>
                  <div className="py-1">
                    <label htmlFor="book-coupon" className="block text-[11px] font-semibold uppercase tracking-wider text-rd-muted">
                      Promo / Coupon Code
                    </label>
                    <div className="mt-1 flex gap-1.5">
                      <input
                        id="book-coupon"
                        type="text"
                        placeholder="WEDDING10"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        className="w-full flex-1 rounded-sm border border-rd-border bg-rd-bg px-2.5 py-1.5 font-mono text-xs uppercase text-rd-ink focus:border-rd-primary focus:outline-none"
                      />
                      {appliedCouponCode ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedCouponCode('')
                            setCouponInput('')
                          }}
                          className="cursor-pointer rounded-sm border border-rd-border px-2.5 py-1.5 text-xs font-medium text-rd-muted hover:text-rd-ink"
                        >
                          Remove
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!couponInput.trim()}
                          onClick={() => setAppliedCouponCode(couponInput.trim().toUpperCase())}
                          className="cursor-pointer rounded-sm bg-rd-secondary px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                        >
                          Apply
                        </button>
                      )}
                    </div>
                    {quote.coupon_error && (
                      <p className="mt-1 text-xs font-medium text-rose-700">{quote.coupon_error}</p>
                    )}
                  </div>
                  {Number(quote.discount ?? 0) > 0 && (
                    <div className="flex justify-between text-rd-tertiary">
                      <span>Discount{quote.coupon_code ? ` (${quote.coupon_code})` : ''}</span>
                      <span className="font-mono font-semibold tabular-nums">
                        -{formatCurrency(quote.discount, quote.currency)}
                      </span>
                    </div>
                  )}
                  {Number(quote.gst_percent ?? 0) > 0 && (
                    <div className="flex justify-between text-rd-muted">
                      <span>GST ({Number(quote.gst_percent)}%)</span>
                      <span className="font-mono font-medium tabular-nums text-rd-ink">
                        +{formatCurrency(quote.gst_amount ?? '0', quote.currency)}
                      </span>
                    </div>
                  )}
                  <div className="mt-3 flex justify-between border-t border-rd-border/70 pt-3 text-base font-semibold text-rd-ink">
                    <span>Server Quote Total</span>
                    <span className="font-mono tabular-nums text-rd-primary">
                      {formatCurrency(quote.total, quote.currency)}
                    </span>
                  </div>
                </>
              ) : null}
            </div>

            <div className="mt-5 flex items-start gap-2 rounded-xl bg-rd-surface-low p-3.5 text-xs text-rd-muted">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-rd-secondary" />
              <span>
                No online payment is collected here. Once reviewed, our desk confirms availability and shares dispatch details.
              </span>
            </div>

            <div className="mt-3 flex items-center gap-2 text-xs text-rd-muted">
              <ShieldCheck className="h-4 w-4 text-rd-tertiary" />
              <span>Protected against duplicate submissions via idempotent requests.</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

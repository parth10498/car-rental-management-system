import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { AlertCircle, Calendar, Check, Clock, Fuel, Palette, Settings2, ShieldCheck, UserCheck, Users } from 'lucide-react'
import { calculateCarQuote, fetchCarAvailability, fetchPublicCar } from '../../api/endpoints'
import { queryKeys } from '../../api/queryKeys'
import { PageMeta } from '../../components/PageMeta'
import { FleetImage } from '../../components/FleetImage'
import { ErrorState } from '../../components/StateFeedback'
import { useSiteSettings } from '../../hooks/useSiteSettings'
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

export function CarDetailPage() {
  const { slug = '' } = useParams()
  const [searchParams] = useSearchParams()
  const { data: settings } = useSiteSettings()
  const today = todayBusinessDate(settings?.timezone || 'Asia/Kolkata')

  const [selectedImageIdx, setSelectedImageIdx] = useState(0)
  const [startDate, setStartDate] = useState(searchParams.get('start_date') || addDaysToYmd(today, 2))
  const [endDate, setEndDate] = useState(searchParams.get('end_date') || addDaysToYmd(today, 3))
  const [occasionId, setOccasionId] = useState<number | null>(null)
  const [timeSlotId, setTimeSlotId] = useState<number | null>(null)
  const [pickupTime, setPickupTime] = useState<string>(searchParams.get('pickup_time') || '10:00')
  const [couponInput, setCouponInput] = useState<string>(searchParams.get('coupon_code')?.toUpperCase() || '')
  const [appliedCouponCode, setAppliedCouponCode] = useState<string>(searchParams.get('coupon_code')?.toUpperCase() || '')
  const [quote, setQuote] = useState<Quote | null>(null)
  const [quoteError, setQuoteError] = useState('')

  const carQuery = useQuery({
    queryKey: queryKeys.publicCar(slug),
    queryFn: () => fetchPublicCar(slug),
    enabled: Boolean(slug),
  })

  const availEnd = addDaysToYmd(today, 90)
  const availabilityQuery = useQuery({
    queryKey: queryKeys.carAvailability(slug, today, availEnd),
    queryFn: ({ signal }) => fetchCarAvailability(slug, today, availEnd, signal),
    enabled: Boolean(slug),
  })

  const car = carQuery.data

  useEffect(() => {
    if (!car) return
    const occSlug = searchParams.get('occasion')
    if (occSlug && car.occasions?.length) {
      const matched = car.occasions.find((o) => o.slug === occSlug)
      if (matched) {
        setOccasionId(matched.id)
        return
      }
    }
    if (car.occasions?.length && occasionId === null) {
      setOccasionId(car.occasions[0].id)
    }
  }, [car, searchParams, occasionId])

  useEffect(() => {
    if (!car?.time_slots?.length || timeSlotId !== null) return
    const paramSlot = Number(searchParams.get('time_slot_id') || 0)
    const matchedParam = paramSlot ? car.time_slots.find((s) => s.time_slot_id === paramSlot) : undefined
    const preferred =
      matchedParam ??
      car.time_slots.find((s) => s.hours === 24) ??
      car.time_slots[0]
    if (preferred) {
      setTimeSlotId(preferred.time_slot_id)
      if (!searchParams.get('end_date')) {
        setEndDate(computeSlotWindow(startDate, pickupTime, preferred.hours).endDate)
      }
    }
  }, [car, searchParams, timeSlotId, startDate, pickupTime])

  useEffect(() => {
    if (!car || !startDate) return
    const chosen = (car.time_slots ?? []).find((s) => s.time_slot_id === timeSlotId)
    if (!chosen) return
    const nextEnd = computeSlotWindow(startDate, pickupTime, chosen.hours).endDate
    if (nextEnd !== endDate) {
      setEndDate(nextEnd)
    }
  }, [car, timeSlotId, startDate, pickupTime, endDate])

  useEffect(() => {
    if (!car || !startDate || !endDate || endDate < startDate) return
    const controller = new AbortController()
    setQuoteError('')

    calculateCarQuote(
      car.slug,
      {
        start_date: startDate,
        end_date: endDate,
        occasion_id: occasionId,
        time_slot_id: timeSlotId,
        pickup_time: pickupTime,
        coupon_code: appliedCouponCode || null,
      },
      controller.signal,
    )
      .then((res) => setQuote(res))
      .catch((err) => {
        if (controller.signal.aborted) return
        setQuote(null)
        setQuoteError(err?.response?.data?.message || 'Unable to compute quote for these dates.')
      })

    return () => controller.abort()
  }, [car, startDate, endDate, occasionId, timeSlotId, pickupTime, appliedCouponCode])

  if (carQuery.isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-96 animate-pulse rounded-2xl bg-stone-200" />
      </div>
    )
  }

  if (carQuery.isError || !car) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <ErrorState message="Vehicle not found or currently unavailable." onRetry={() => carQuery.refetch()} />
      </div>
    )
  }

  const images = car.images ?? []
  const activeImage = images[selectedImageIdx] ?? images[0]
  const unavailableDates = availabilityQuery.data?.unavailable_dates ?? []
  const unavailableWindows = availabilityQuery.data?.unavailable_windows ?? []
  const activeSlot = (car.time_slots ?? []).find((s) => s.time_slot_id === timeSlotId) ?? null
  const computedEnd = activeSlot ? computeSlotWindow(startDate, pickupTime, activeSlot.hours) : null
  const effectiveEndDate = computedEnd?.endDate || endDate
  const selectedDayBusyWindows = unavailableWindows.filter(
    (w) => w.date <= effectiveEndDate && w.end_date >= startDate,
  )

  const handleSelectSlot = (slotId: number) => {
    setTimeSlotId(slotId)
    const chosen = (car.time_slots ?? []).find((s) => s.time_slot_id === slotId)
    if (chosen) {
      setEndDate(computeSlotWindow(startDate, pickupTime, chosen.hours).endDate)
    }
  }

  const bookParams = new URLSearchParams({
    start_date: startDate,
    end_date: effectiveEndDate,
    pickup_time: pickupTime,
  })
  if (occasionId) bookParams.set('occasion_id', String(occasionId))
  if (timeSlotId) bookParams.set('time_slot_id', String(timeSlotId))
  if (appliedCouponCode && !quote?.coupon_error) bookParams.set('coupon_code', appliedCouponCode)

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PageMeta
        title={`${car.name} — ${settings?.business_name || 'RoyalDrive Rentals'}`}
        description={car.description || `${car.make} ${car.model} available for occasion rentals.`}
      />

      <nav aria-label="Breadcrumb" className="mb-6 text-xs text-stone-500">
        <Link to="/" className="hover:text-stone-900">Home</Link> /{' '}
        <Link to="/cars" className="hover:text-stone-900">Fleet</Link> /{' '}
        <span className="font-semibold text-stone-900">{car.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left: Gallery & Details */}
        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-xl border border-rd-border bg-rd-surface-low">
            {activeImage ? (
              <FleetImage
                src={activeImage.url}
                alt={activeImage.alt_text || car.name}
                loading="eager"
                className="aspect-[16/10] w-full"
              />
            ) : (
              <div className="flex aspect-[16/10] items-center justify-center text-rd-muted">No photos uploaded</div>
            )}
          </div>

          {images.length > 1 && (
            <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`overflow-hidden rounded-lg border-2 transition ${
                    idx === selectedImageIdx ? 'border-rd-primary' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <FleetImage
                    src={img.thumbnail_url || img.url}
                    alt={img.alt_text}
                    className="h-16 w-24"
                  />
                </button>
              ))}
            </div>
          )}

          <div className="mt-8 rounded-xl border border-rd-border bg-rd-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-rd-secondary-soft/50 px-3 py-1 text-xs font-semibold text-rd-secondary">
                {car.category?.name || 'Luxury Fleet'}
              </span>
              <span className="text-sm text-rd-muted">
                {car.make} {car.model} {car.year ? `(${car.year})` : ''}
              </span>
            </div>

            <h1 className="mt-3 font-serif text-3xl font-semibold text-rd-ink sm:text-4xl">{car.name}</h1>

            <div className="mt-5 grid grid-cols-2 gap-4 border-y border-rd-surface-mid py-4 text-sm text-rd-ink sm:grid-cols-4">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-rd-secondary" />
                <span>{car.seats} Seats</span>
              </div>
              <div className="flex items-center gap-2 capitalize">
                <Settings2 className="h-4 w-4 text-rd-secondary" />
                <span>{car.transmission}</span>
              </div>
              <div className="flex items-center gap-2 capitalize">
                <Fuel className="h-4 w-4 text-rd-secondary" />
                <span>{car.fuel_type}</span>
              </div>
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-rd-secondary" />
                <span>{car.color}</span>
              </div>
            </div>

            {car.description && (
              <p className="mt-5 text-sm leading-relaxed text-rd-muted">{car.description}</p>
            )}

            {car.driver_required && (
              <div className="mt-6 rounded-xl border border-[#BBDCD8] bg-rd-tertiary-soft p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-5 w-5 text-rd-tertiary" />
                    <h2 className="text-sm font-semibold text-rd-ink">
                      With Dedicated Driver (Mandatory by Admin)
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-rd-tertiary px-2.5 py-0.5 text-xs font-semibold text-white">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#8DD6CE]" />
                    Driver Included
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-rd-muted">
                  Admin policy requires a professional driver with this vehicle for the duration of your booking.
                </p>
                {car.driver && (
                  <div className="mt-3 grid grid-cols-1 gap-2 border-t border-[#BBDCD8] pt-3 text-xs sm:grid-cols-3">
                    <div>
                      <span className="block text-rd-muted">Assigned Driver</span>
                      <strong className="text-rd-ink">{car.driver.name}</strong>
                    </div>
                    <div>
                      <span className="block text-rd-muted">Experience</span>
                      <strong className="text-rd-ink">{car.driver.experience_years} years</strong>
                    </div>
                    <div>
                      <span className="block text-rd-muted">Languages</span>
                      <strong className="text-rd-ink">{car.driver.languages || 'English, Hindi'}</strong>
                    </div>
                  </div>
                )}
              </div>
            )}

            {(car.amenities?.length ?? 0) > 0 && (
              <div className="mt-6">
                <h2 className="text-xs font-semibold uppercase tracking-widest text-rd-secondary">Included Amenities</h2>
                <ul className="mt-3 grid grid-cols-1 gap-2 text-sm text-rd-ink sm:grid-cols-2">
                  {car.amenities!.map((am) => (
                    <li key={am.id} className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-rd-tertiary" />
                      {am.name}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {(car.time_slots?.length ?? 0) > 0 && (
              <div className="mt-6 border-t border-rd-surface-mid pt-6">
                <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-rd-secondary">
                  <Clock className="h-4 w-4 text-rd-secondary" />
                  Available Time Slots
                </h2>
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {car.time_slots!.map((slot) => {
                    const active = timeSlotId === slot.time_slot_id
                    return (
                      <button
                        key={slot.time_slot_id}
                        type="button"
                        onClick={() => handleSelectSlot(slot.time_slot_id)}
                        aria-pressed={active}
                        className={`cursor-pointer rounded-lg border px-3 py-2.5 text-left text-sm transition ${
                          active
                            ? 'border-rd-primary bg-rd-primary-soft/50 ring-1 ring-rd-primary'
                            : 'border-rd-border bg-rd-surface-low hover:border-rd-primary'
                        }`}
                      >
                        <span className="block text-xs text-rd-muted">{slot.name}</span>
                        <strong className="font-mono text-sm tabular-nums text-rd-ink">
                          {formatCurrency(slot.effective_rate)}
                        </strong>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {(car.rates?.length ?? 0) > 0 && (
              <div className="mt-6 border-t border-rd-surface-mid pt-6">
                <h2 className="text-xs font-semibold uppercase tracking-widest text-rd-secondary">Occasion Rate Guide</h2>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="flex justify-between rounded-sm bg-rd-surface-low px-3 py-2 text-sm">
                    <span className="text-rd-muted">Standard Daily Rate</span>
                    <strong className="font-mono tabular-nums text-rd-ink">{formatCurrency(car.daily_rate)}</strong>
                  </div>
                  {car.rates!.map((r) => (
                    <div key={r.id} className="flex justify-between rounded-sm bg-rd-surface-low px-3 py-2 text-sm">
                      <span className="text-rd-muted">{r.occasion_name}</span>
                      <strong className="font-mono tabular-nums text-rd-ink">{formatCurrency(r.daily_rate)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Live Quote & Availability Box */}
        <aside className="lg:col-span-5">
          <div className="rd-sticky-shadow sticky top-24 rounded-xl border border-rd-border bg-rd-card p-6">
            <div className="flex items-baseline justify-between border-b border-rd-surface-mid pb-4">
              <div>
                <span className="font-mono text-2xl font-semibold tabular-nums text-rd-ink">
                  {formatCurrency(quote?.daily_rate || car.daily_rate)}
                </span>
                <span className="text-sm text-rd-muted">
                  {' '}
                  / {quote?.time_slot_name ? quote.time_slot_name : 'day'}
                </span>
              </div>
              <span className="text-xs font-medium text-rd-muted">Inclusive calendar days</span>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="detail-occasion" className="block text-xs font-semibold uppercase tracking-wider text-rd-muted">
                  Select Occasion
                </label>
                <select
                  id="detail-occasion"
                  value={occasionId ?? ''}
                  onChange={(e) => setOccasionId(e.target.value ? Number(e.target.value) : null)}
                  className="mt-1.5 w-full rounded-sm border border-rd-border bg-rd-bg px-3 py-2.5 text-sm text-rd-ink focus:border-rd-primary focus:outline-none"
                >
                  {(car.occasions ?? []).map((occ) => (
                    <option key={occ.id} value={occ.id}>
                      {occ.name}
                    </option>
                  ))}
                </select>
              </div>

              {(car.time_slots?.length ?? 0) > 0 && (
                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-rd-muted">
                    Select Time Slot
                  </span>
                  <div className="mt-1.5 grid grid-cols-2 gap-2" role="group" aria-label="Select Time Slot">
                    {car.time_slots!.map((slot) => {
                      const active = timeSlotId === slot.time_slot_id
                      return (
                        <button
                          key={slot.time_slot_id}
                          type="button"
                          onClick={() => handleSelectSlot(slot.time_slot_id)}
                          aria-pressed={active}
                          className={`cursor-pointer rounded-sm border px-3 py-2 text-left text-xs transition ${
                            active
                              ? 'border-rd-primary bg-rd-primary-soft/50 text-rd-primary ring-1 ring-rd-primary'
                              : 'border-rd-border bg-rd-bg text-rd-ink hover:border-rd-primary'
                          }`}
                        >
                          <span className="block font-semibold">{slot.name}</span>
                          <span className="font-mono text-xs tabular-nums text-rd-muted">
                            {formatCurrency(slot.effective_rate)}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="detail-start" className="block text-xs font-semibold uppercase tracking-wider text-rd-muted">
                    Start Date
                  </label>
                  <input
                    id="detail-start"
                    type="date"
                    min={today}
                    value={startDate}
                    onChange={(e) => {
                      const val = e.target.value
                      setStartDate(val)
                      if (endDate < val) setEndDate(val)
                    }}
                    className="mt-1.5 w-full rounded-sm border border-rd-border bg-rd-bg px-3 py-2 text-sm text-rd-ink focus:border-rd-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="detail-end" className="block text-xs font-semibold uppercase tracking-wider text-rd-muted">
                    End Date
                  </label>
                  <input
                    id="detail-end"
                    type="date"
                    min={startDate || today}
                    value={effectiveEndDate}
                    readOnly={Boolean(activeSlot)}
                    onChange={(e) => setEndDate(e.target.value)}
                    className={`mt-1.5 w-full rounded-sm border border-rd-border px-3 py-2 text-sm text-rd-ink focus:border-rd-primary focus:outline-none ${
                      activeSlot ? 'bg-rd-surface-low text-rd-muted' : 'bg-rd-bg'
                    }`}
                  />
                  {activeSlot && (
                    <span className="mt-1 block text-xs text-rd-muted">
                      Auto-set from {activeSlot.name} (1 package)
                    </span>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="detail-pickup-time" className="block text-xs font-semibold uppercase tracking-wider text-rd-muted">
                  Pickup Time
                </label>
                <select
                  id="detail-pickup-time"
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  className="mt-1.5 w-full rounded-sm border border-rd-border bg-rd-bg px-3 py-2 text-sm text-rd-ink focus:border-rd-primary focus:outline-none"
                >
                  {PICKUP_TIME_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {activeSlot && computedEnd?.endTime && (
                  <p className="mt-1.5 text-xs text-rd-muted">
                    Trip window:{' '}
                    <strong className="font-mono tabular-nums text-rd-ink">
                      {formatTime12h(pickupTime)} – {formatTime12h(computedEnd.endTime)}
                      {computedEnd.dayOffset > 0 ? ` (+${computedEnd.dayOffset}d)` : ''}
                    </strong>{' '}
                    ({activeSlot.name})
                  </p>
                )}
              </div>

              {selectedDayBusyWindows.length > 0 && (
                <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-xs text-rose-950">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <Clock className="h-3.5 w-3.5 text-rose-700" />
                    Fleet Not Available During Selected Dates
                  </div>
                  <ul className="mt-1.5 space-y-1">
                    {selectedDayBusyWindows.map((w, idx) => (
                      <li key={`${w.date}-${idx}`}>
                        {formatReadableDate(w.date)}:{' '}
                        <strong>
                          {w.is_full_day || !w.pickup_time || !w.end_time
                            ? w.slot_name || 'All Day Reserved'
                            : `${formatTime12h(w.pickup_time)} – ${formatTime12h(w.end_time)} (${w.slot_name || 'Booked'})`}
                        </strong>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {quoteError && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{quoteError}</span>
                </div>
              )}

              <div>
                <label htmlFor="detail-coupon" className="block text-xs font-semibold uppercase tracking-wider text-rd-muted">
                  Promo / Coupon Code
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="detail-coupon"
                    type="text"
                    placeholder="e.g. WEDDING10"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    className="w-full flex-1 rounded-sm border border-rd-border bg-rd-bg px-3 py-2 font-mono text-sm uppercase text-rd-ink focus:border-rd-primary focus:outline-none"
                  />
                  {appliedCouponCode ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCouponCode('')
                        setCouponInput('')
                      }}
                      className="cursor-pointer rounded-sm border border-rd-border px-3 py-2 text-xs font-semibold text-rd-muted hover:text-rd-ink"
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!couponInput.trim()}
                      onClick={() => setAppliedCouponCode(couponInput.trim().toUpperCase())}
                      className="cursor-pointer rounded-sm bg-rd-secondary px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                    >
                      Apply
                    </button>
                  )}
                </div>
                {quote?.coupon_error && (
                  <p className="mt-1 text-xs font-medium text-rose-700">{quote.coupon_error}</p>
                )}
                {quote?.coupon_code && !quote?.coupon_error && (
                  <p className="mt-1 text-xs font-medium text-rd-tertiary">
                    Applied {quote.coupon_code} ({quote.coupon_name || 'Offer'}) — saving {formatCurrency(quote.discount, quote.currency)}
                  </p>
                )}
              </div>

              {quote && (
                <div className="rounded-xl border border-rd-border/70 bg-rd-surface-low p-4 text-sm">
                  <div className="flex justify-between text-rd-muted">
                    <span>
                      {formatCurrency(quote.daily_rate)} &times;{' '}
                      {quote.time_slot_name && quote.rental_days === 1
                        ? `1 package (${quote.time_slot_name})`
                        : `${quote.rental_days} day(s)`}
                    </span>
                    <span className="font-mono font-medium tabular-nums text-rd-ink">
                      {formatCurrency(quote.subtotal, quote.currency)}
                    </span>
                  </div>
                  {Number(quote.discount ?? 0) > 0 && (
                    <div className="mt-1.5 flex justify-between text-rd-tertiary">
                      <span>Discount{quote.coupon_code ? ` (${quote.coupon_code})` : ''}</span>
                      <span className="font-mono font-semibold tabular-nums">
                        -{formatCurrency(quote.discount, quote.currency)}
                      </span>
                    </div>
                  )}
                  {Number(quote.gst_percent ?? 0) > 0 && (
                    <div className="mt-1.5 flex justify-between text-rd-muted">
                      <span>GST ({Number(quote.gst_percent)}%)</span>
                      <span className="font-mono font-medium tabular-nums text-rd-ink">
                        +{formatCurrency(quote.gst_amount ?? '0', quote.currency)}
                      </span>
                    </div>
                  )}
                  <div className="mt-2.5 flex justify-between border-t border-rd-border/70 pt-2.5 text-base font-semibold text-rd-ink">
                    <span>Estimated Total</span>
                    <span className="font-mono tabular-nums text-rd-primary">
                      {formatCurrency(quote.total, quote.currency)}
                    </span>
                  </div>
                  {quote.is_available === false ? (
                    <p className="mt-2 text-xs font-semibold text-rose-700">
                      This time window overlaps an existing booking or block. Pick another time or date.
                    </p>
                  ) : (
                    <p className="mt-2 text-xs text-rd-tertiary">
                      Time window currently appears open. Final confirmation is handled by our dispatch desk.
                    </p>
                  )}
                </div>
              )}

              {(unavailableWindows.length > 0 || unavailableDates.length > 0) && (
                <div className="rounded-xl border border-stone-200 p-3 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-stone-800">
                    <Calendar className="h-3.5 w-3.5 text-amber-700" />
                    Upcoming Fleet Busy Times &amp; Dates
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {unavailableWindows.length > 0
                      ? unavailableWindows.slice(0, 10).map((w, idx) => (
                          <span
                            key={`${w.date}-${idx}`}
                            className="rounded border border-rose-200 bg-rose-50 px-2 py-0.5 text-rose-800"
                          >
                            {formatReadableDate(w.date)} ·{' '}
                            {w.is_full_day || !w.pickup_time || !w.end_time
                              ? 'Full Day'
                              : `${formatTime12h(w.pickup_time)}–${formatTime12h(w.end_time)}`}
                          </span>
                        ))
                      : unavailableDates.slice(0, 12).map((d) => (
                          <span key={d} className="rounded border border-rose-200 bg-rose-50 px-2 py-0.5 text-rose-800">
                            {formatReadableDate(d)}
                          </span>
                        ))}
                  </div>
                </div>
              )}

              <Link
                to={`/book/${car.slug}?${bookParams.toString()}`}
                className={`block w-full rounded-sm px-5 py-3 text-center text-sm font-semibold text-white transition ${
                  quote?.is_available === false
                    ? 'pointer-events-none bg-stone-400'
                    : 'bg-rd-primary hover:bg-rd-primary-hover'
                }`}
              >
                Request Booking
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

import { Link, useLocation } from 'react-router-dom'
import { CheckCircle2, Clock, MessageCircle } from 'lucide-react'
import { PageMeta } from '../../components/PageMeta'
import { StatusBadge } from '../../components/StatusBadge'
import { useSiteSettings } from '../../hooks/useSiteSettings'
import type { PublicBookingConfirmation } from '../../types/api'
import { buildWhatsAppUrl, formatCurrency, formatReadableDate, formatTime12h } from '../../utils/format'

export function BookingSuccessPage() {
  const location = useLocation()
  const { data: settings } = useSiteSettings()

  const state = location.state as { confirmation?: PublicBookingConfirmation; message?: string } | null
  const confirmation = state?.confirmation

  const whatsappHref = buildWhatsAppUrl(
    settings?.whatsapp_number || settings?.contact_phone || '+919712165616',
    confirmation
      ? `Hello ${settings?.business_name || 'RoyalDrive Rentals'}, I just submitted booking request ${confirmation.reference} for ${confirmation.car_name ?? 'a vehicle'}.`
      : `Hello ${settings?.business_name || 'RoyalDrive Rentals'}, I have a question regarding my booking request.`,
  )

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <PageMeta title="Booking Request Received" description="Your booking request has been submitted for confirmation." />

      <div className="rounded-xl border border-rd-border bg-rd-card p-8 rd-sticky-shadow">
        <div className="flex items-center gap-3.5">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-rd-secondary-soft/45 text-rd-secondary">
            <Clock className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-serif text-2xl font-semibold text-rd-ink">Booking Request Received</h1>
            <p className="text-sm text-rd-muted">
              {state?.message || 'Your request is pending verification by our concierge desk.'}
            </p>
          </div>
        </div>

        {confirmation ? (
          <div className="mt-6 space-y-3 rounded-xl border border-rd-border bg-rd-surface-low p-5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rd-border/70 pb-3">
              <span className="text-rd-muted">Booking Reference</span>
              <span className="font-mono text-base font-semibold tabular-nums text-rd-primary">{confirmation.reference}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-rd-muted">Status</span>
              <StatusBadge status={confirmation.status} />
            </div>
            {confirmation.car_name && (
              <div className="flex justify-between">
                <span className="text-rd-muted">Vehicle</span>
                <span className="font-medium text-rd-ink">{confirmation.car_name}</span>
              </div>
            )}
            {confirmation.driver_required && (
              <div className="flex justify-between">
                <span className="text-rd-muted">Driver</span>
                <span className="font-medium text-rd-tertiary">
                  {confirmation.driver_name ? `${confirmation.driver_name} (Included)` : 'Included (Mandatory)'}
                </span>
              </div>
            )}
            {confirmation.pickup_address && (
              <div className="flex justify-between gap-4">
                <span className="text-rd-muted">Pickup Location</span>
                <span className="text-right font-medium text-rd-ink">
                  {confirmation.pickup_address}
                  {confirmation.pickup_map_url && (
                    <a
                      href={confirmation.pickup_map_url}
                      target="_blank"
                      rel="noreferrer"
                      className="ml-2 text-xs font-semibold text-rd-primary underline"
                    >
                      Map
                    </a>
                  )}
                </span>
              </div>
            )}
            {confirmation.time_slot_name && (
              <div className="flex justify-between">
                <span className="text-rd-muted">Time Slot</span>
                <span className="font-medium text-rd-ink">{confirmation.time_slot_name}</span>
              </div>
            )}
            {confirmation.pickup_time && (
              <div className="flex justify-between">
                <span className="text-rd-muted">Trip Hours</span>
                <span className="font-mono text-xs font-medium tabular-nums text-rd-ink">
                  {formatTime12h(confirmation.pickup_time)}
                  {confirmation.end_time ? ` – ${formatTime12h(confirmation.end_time)}` : ''}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-rd-muted">Dates (Inclusive)</span>
              <span className="font-medium text-rd-ink">
                {formatReadableDate(confirmation.start_date)} – {formatReadableDate(confirmation.end_date)} (
                {confirmation.time_slot_name && confirmation.rental_days === 1
                  ? `1 package · ${confirmation.time_slot_name}`
                  : `${confirmation.rental_days} day${confirmation.rental_days === 1 ? '' : 's'}`}
                )
              </span>
            </div>
            {(confirmation.has_aadhaar_document || confirmation.has_driving_license_document) && (
              <div className="flex justify-between gap-4">
                <span className="text-rd-muted">Documents Attached</span>
                <span className="text-right font-medium text-rd-tertiary">
                  {[
                    confirmation.has_aadhaar_document ? 'Aadhaar Card' : null,
                    confirmation.has_driving_license_document ? 'Driving License' : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-rd-border/70 pt-3 text-sm text-rd-muted">
              <span>Subtotal</span>
              <span className="font-mono font-medium tabular-nums text-rd-ink">
                {formatCurrency(confirmation.subtotal, confirmation.currency)}
              </span>
            </div>
            {Number(confirmation.discount ?? 0) > 0 && (
              <div className="flex justify-between text-sm text-rd-tertiary">
                <span>Discount{confirmation.coupon_code_snapshot ? ` (${confirmation.coupon_code_snapshot})` : ''}</span>
                <span className="font-mono font-semibold tabular-nums">
                  -{formatCurrency(confirmation.discount, confirmation.currency)}
                </span>
              </div>
            )}
            {Number(confirmation.gst_percent_snapshot ?? 0) > 0 && (
              <div className="flex justify-between text-sm text-rd-muted">
                <span>GST ({Number(confirmation.gst_percent_snapshot)}%)</span>
                <span className="font-mono font-medium tabular-nums text-rd-ink">
                  +{formatCurrency(confirmation.gst_amount ?? '0', confirmation.currency)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-rd-border/70 pt-3 text-base font-semibold text-rd-ink">
              <span>Quoted Total</span>
              <span className="font-mono tabular-nums text-rd-primary">
                {formatCurrency(confirmation.total, confirmation.currency)}
              </span>
            </div>
          </div>
        ) : (
          <div className="mt-6 rounded-xl bg-rd-surface-low p-4 text-sm text-rd-muted">
            Please save your booking reference shown after submission or check your confirmation email.
          </div>
        )}

        <div className="mt-6 rounded-xl border border-[#BBDCD8] bg-rd-tertiary-soft p-4 text-sm text-rd-tertiary">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-rd-tertiary" />
            <div>
              <p className="font-semibold">What happens next?</p>
              <p className="mt-1 text-xs leading-relaxed text-rd-ink/80">
                Dates are reserved only after our team confirms your request. You will receive an email update as soon as your booking is confirmed.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-rd-tertiary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rd-tertiary-hover"
          >
            <MessageCircle className="h-4 w-4" />
            Message Concierge on WhatsApp
          </a>
          <Link
            to="/cars"
            className="rounded-sm border border-rd-border px-5 py-2.5 text-sm font-semibold text-rd-ink transition hover:border-rd-primary hover:text-rd-primary"
          >
            Browse More Cars
          </Link>
        </div>
      </div>
    </div>
  )
}

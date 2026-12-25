import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, CheckCircle2, Ban, ExternalLink, FileText, MapPin, MessageCircle, UserCheck, XCircle } from 'lucide-react'
import {
  adminBookingDocumentPath,
  cancelAdminBooking,
  completeAdminBooking,
  confirmAdminBooking,
  fetchAdminBooking,
  openAdminDocument,
  rejectAdminBooking,
} from '../../api/endpoints'
import { extractApiError } from '../../api/client'
import { queryKeys } from '../../api/queryKeys'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { PageMeta } from '../../components/PageMeta'
import { ErrorState, TableSkeleton } from '../../components/StateFeedback'
import { StatusBadge } from '../../components/StatusBadge'
import { useToast } from '../../components/ToastContext'
import { useAuth } from '../../hooks/useAuth'
import { buildWhatsAppUrl, formatCurrency, formatReadableDate, formatTime12h } from '../../utils/format'

type ActionKind = 'confirm' | 'reject' | 'cancel' | 'complete' | null

export function AdminBookingDetailPage() {
  const { id = '' } = useParams()
  const queryClient = useQueryClient()
  const { notify } = useToast()
  const { hasPermission } = useAuth()
  const [action, setAction] = useState<ActionKind>(null)

  const query = useQuery({
    queryKey: queryKeys.adminBooking(id),
    queryFn: () => fetchAdminBooking(id),
    enabled: Boolean(id),
  })

  const mutation = useMutation({
    mutationFn: async ({ kind, reason }: { kind: Exclude<ActionKind, null>; reason: string }) => {
      if (kind === 'confirm') return confirmAdminBooking(id, reason || undefined)
      if (kind === 'reject') return rejectAdminBooking(id, reason)
      if (kind === 'cancel') return cancelAdminBooking(id, reason)
      return completeAdminBooking(id, reason || undefined)
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.adminBooking(id), updated)
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] })
      queryClient.invalidateQueries({ queryKey: ['admin-calendar'] })
      queryClient.invalidateQueries({ queryKey: queryKeys.adminDashboard })
      setAction(null)
      notify(`Booking marked ${updated.status}.`, 'success')
    },
    onError: (err) => {
      setAction(null)
      notify(extractApiError(err).message, 'error')
    },
  })

  if (query.isLoading) return <TableSkeleton rows={6} />
  if (query.isError || !query.data) {
    return <ErrorState message="Booking not found." onRetry={() => query.refetch()} />
  }

  const booking = query.data
  const canConfirm = hasPermission('bookings.confirm')
  const canCancel = hasPermission('bookings.cancel')

  const handleOpenDocument = async (type: 'aadhaar' | 'driving_license') => {
    try {
      await openAdminDocument(adminBookingDocumentPath(booking.id, type), `${booking.reference}-${type}`)
    } catch (err) {
      notify(extractApiError(err).message, 'error')
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageMeta title={`Booking ${booking.reference} — Admin`} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/admin/bookings" className="text-xs font-medium text-amber-800 hover:underline">
            &larr; Back to Bookings
          </Link>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="font-mono text-2xl font-bold text-stone-900">{booking.reference}</h1>
            <StatusBadge status={booking.status} />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {booking.status === 'pending' && canConfirm && (
            <button
              type="button"
              onClick={() => setAction('confirm')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              <Check className="h-4 w-4" />
              Confirm Booking
            </button>
          )}
          {booking.status === 'pending' && (canConfirm || canCancel) && (
            <button
              type="button"
              onClick={() => setAction('reject')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-800 hover:bg-rose-100"
            >
              <XCircle className="h-4 w-4" />
              Reject
            </button>
          )}
          {(booking.status === 'pending' || booking.status === 'confirmed') && canCancel && (
            <button
              type="button"
              onClick={() => setAction('cancel')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-100"
            >
              <Ban className="h-4 w-4" />
              Cancel Booking
            </button>
          )}
          {booking.status === 'confirmed' && canConfirm && (
            <button
              type="button"
              onClick={() => setAction('complete')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800"
            >
              <CheckCircle2 className="h-4 w-4" />
              Mark Completed
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-stone-900">Customer &amp; Itinerary</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">Customer Name</dt>
              <dd className="font-medium text-stone-900">{booking.customer_name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">Email</dt>
              <dd className="font-medium text-stone-900">{booking.email}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">Phone</dt>
              <dd className="font-medium text-stone-900">{booking.phone}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">Vehicle</dt>
              <dd className="font-medium text-stone-900">{booking.car?.name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">Occasion</dt>
              <dd className="font-medium text-stone-900">{booking.occasion?.name ?? '—'}</dd>
            </div>
            {booking.slot_name_snapshot && (
              <div className="flex justify-between gap-4">
                <dt className="text-stone-500">Time Slot</dt>
                <dd className="font-medium text-stone-900">
                  {booking.slot_name_snapshot}
                  {booking.slot_hours_snapshot ? ` (${booking.slot_hours_snapshot} hrs)` : ''}
                </dd>
              </div>
            )}
            {booking.pickup_time && (
              <div className="flex justify-between gap-4">
                <dt className="text-stone-500">Pickup &amp; Return Time</dt>
                <dd className="font-medium text-stone-900">
                  {formatTime12h(booking.pickup_time)}
                  {booking.end_time ? ` – ${formatTime12h(booking.end_time)}` : ''}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">Dates (Inclusive)</dt>
              <dd className="font-medium text-stone-900">
                {formatReadableDate(booking.start_date)} – {formatReadableDate(booking.end_date)} ({booking.rental_days} days)
              </dd>
            </div>
            <div className="border-t border-stone-100 pt-3">
              <dt className="text-stone-500">Customer Pickup Location</dt>
              <dd className="mt-1 font-medium text-stone-900">{booking.pickup_address}</dd>
              <div className="mt-2 flex flex-wrap gap-2">
                <a
                  href={
                    booking.pickup_map_url ||
                    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(booking.pickup_address)}`
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1 text-xs font-medium text-stone-800 hover:bg-stone-100"
                >
                  <MapPin className="h-3.5 w-3.5 text-amber-700" />
                  {booking.pickup_map_url ? 'Open Shared Pin' : 'View in Google Maps'}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
            {booking.car?.driver_required && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
                <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-900">
                  <UserCheck className="h-4 w-4 text-amber-700" />
                  Driver Dispatch
                </dt>
                <dd className="mt-1.5 text-sm font-medium text-stone-900">
                  {booking.car.driver
                    ? `${booking.car.driver.name}${booking.car.driver.phone ? ` · ${booking.car.driver.phone}` : ''}`
                    : 'Driver required (assign on vehicle)'}
                </dd>
                {booking.car.driver?.phone && (
                  <a
                    href={buildWhatsAppUrl(
                      booking.car.driver.phone,
                      `Dispatch Alert (${booking.reference}): Pickup ${booking.customer_name} (${booking.phone}) in ${booking.car.name} on ${formatReadableDate(booking.start_date)}${booking.pickup_time ? ` at ${formatTime12h(booking.pickup_time)}` : ''}. Pickup Location: ${booking.pickup_address}${booking.pickup_map_url ? ` (${booking.pickup_map_url})` : ''}`,
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Send Pickup to Driver (WhatsApp)
                  </a>
                )}
              </div>
            )}
            {booking.dropoff_address && (
              <div>
                <dt className="text-stone-500">Drop-off Address</dt>
                <dd className="mt-1 font-medium text-stone-900">{booking.dropoff_address}</dd>
              </div>
            )}
            {booking.notes && (
              <div>
                <dt className="text-stone-500">Customer Notes</dt>
                <dd className="mt-1 text-stone-800">{booking.notes}</dd>
              </div>
            )}
            <div className="border-t border-stone-100 pt-3">
              <dt className="text-stone-500">Customer Documents (Aadhaar / Driving License)</dt>
              <dd className="mt-2 flex flex-wrap gap-2">
                {booking.has_driving_license_document && (
                  <button
                    type="button"
                    onClick={() => void handleOpenDocument('driving_license')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-100"
                  >
                    <FileText className="h-3.5 w-3.5 text-amber-700" />
                    View Driving License
                    <ExternalLink className="h-3 w-3" />
                  </button>
                )}
                {booking.has_aadhaar_document && (
                  <button
                    type="button"
                    onClick={() => void handleOpenDocument('aadhaar')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-100"
                  >
                    <FileText className="h-3.5 w-3.5 text-amber-700" />
                    View Aadhaar Card
                    <ExternalLink className="h-3 w-3" />
                  </button>
                )}
                {!booking.has_driving_license_document && !booking.has_aadhaar_document && (
                  <span className="text-xs text-stone-500">No documents uploaded by customer.</span>
                )}
              </dd>
            </div>
          </dl>
        </section>

        <section className="space-y-6">
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-stone-900">Price Snapshot (Immutable)</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-stone-500">Daily Rate Snapshot</dt>
                <dd>{formatCurrency(booking.daily_rate_snapshot, booking.currency)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Rental Days</dt>
                <dd>{booking.rental_days}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-stone-500">Subtotal</dt>
                <dd>{formatCurrency(booking.subtotal, booking.currency)}</dd>
              </div>
              {Number(booking.gst_percent_snapshot ?? 0) > 0 && (
                <div className="flex justify-between">
                  <dt className="text-stone-500">GST ({Number(booking.gst_percent_snapshot)}%)</dt>
                  <dd>+{formatCurrency(booking.gst_amount ?? '0', booking.currency)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-stone-200 pt-2 text-base font-bold text-stone-900">
                <dt>Total Quoted</dt>
                <dd>{formatCurrency(booking.total, booking.currency)}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-stone-900">Status History</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {(booking.histories ?? []).map((h) => (
                <li key={h.id} className="rounded-lg border border-stone-100 bg-stone-50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold capitalize text-stone-900">
                      {h.from_status ? `${h.from_status} → ${h.to_status}` : h.to_status}
                    </span>
                    <span className="text-xs text-stone-500">
                      {new Date(h.created_at).toLocaleString()}
                    </span>
                  </div>
                  {h.reason && <p className="mt-1 text-xs text-stone-700">{h.reason}</p>}
                  {h.changed_by && <p className="mt-0.5 text-[11px] text-stone-500">By: {h.changed_by.name}</p>}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={action !== null}
        title={
          action === 'confirm'
            ? 'Confirm Booking Allocation'
            : action === 'reject'
              ? 'Reject Booking Request'
              : action === 'cancel'
                ? 'Cancel Booking'
                : 'Mark Booking Completed'
        }
        description={
          action === 'confirm'
            ? `Lock vehicle inventory for ${booking.car?.name} from ${booking.start_date} to ${booking.end_date}?`
            : action === 'cancel'
              ? 'Cancelling a confirmed booking immediately releases its reserved dates back to inventory.'
              : action === 'reject'
                ? 'Rejecting a pending request notifies the customer without reserving inventory.'
                : 'Mark this rental as completed? Requires the rental end date to have arrived.'
        }
        confirmLabel={
          action === 'confirm'
            ? 'Confirm'
            : action === 'reject'
              ? 'Reject Request'
              : action === 'cancel'
                ? 'Cancel Booking'
                : 'Complete'
        }
        tone={action === 'reject' || action === 'cancel' ? 'danger' : 'primary'}
        requireReason={action === 'reject' || action === 'cancel'}
        reasonLabel={action === 'reject' ? 'Rejection Reason' : 'Cancellation Reason'}
        isSubmitting={mutation.isPending}
        onCancel={() => setAction(null)}
        onConfirm={(reason) => action && mutation.mutate({ kind: action, reason })}
      />
    </div>
  )
}

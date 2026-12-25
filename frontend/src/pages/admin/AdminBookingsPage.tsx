import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Download, MapPin, Search } from 'lucide-react'
import { downloadBookingsCsv, fetchAdminBookings, fetchAdminCars } from '../../api/endpoints'
import { extractApiError } from '../../api/client'
import { queryKeys } from '../../api/queryKeys'
import { MultiSelectDropdown } from '../../components/MultiSelectDropdown'
import { PageMeta } from '../../components/PageMeta'
import { PaginationControls } from '../../components/PaginationControls'
import { EmptyState, ErrorState, TableSkeleton } from '../../components/StateFeedback'
import { StatusBadge } from '../../components/StatusBadge'
import { useToast } from '../../components/ToastContext'
import { formatCurrency, formatReadableDate, formatTime12h } from '../../utils/format'

const BOOKING_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
]

export function AdminBookingsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { notify } = useToast()

  const initialStatus = searchParams.get('status')
  const [q, setQ] = useState(searchParams.get('q') ?? '')
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>(
    initialStatus ? initialStatus.split(',').filter(Boolean) : [],
  )
  const [selectedCarIds, setSelectedCarIds] = useState<string[]>(
    searchParams.get('car_id') ? [searchParams.get('car_id')!] : [],
  )
  const [selectedBookingIds, setSelectedBookingIds] = useState<number[]>([])
  const [from, setFrom] = useState(searchParams.get('from') ?? '')
  const [to, setTo] = useState(searchParams.get('to') ?? '')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [exporting, setExporting] = useState(false)

  const filters = {
    q: q || undefined,
    status: selectedStatuses.length === 1 ? selectedStatuses[0] : undefined,
    car_id: selectedCarIds.length === 1 ? selectedCarIds[0] : undefined,
    from: from || undefined,
    to: to || undefined,
    page,
    per_page: perPage,
  }

  const bookingsQuery = useQuery({
    queryKey: queryKeys.adminBookings(filters),
    queryFn: () => fetchAdminBookings(filters),
  })

  const carsQuery = useQuery({
    queryKey: queryKeys.adminCars({ per_page: 50, include_archived: 1 }),
    queryFn: () => fetchAdminCars({ per_page: 50, include_archived: 1 }),
  })

  const visibleBookings = useMemo(() => {
    const list = bookingsQuery.data?.data ?? []
    return list.filter((b) => {
      if (selectedStatuses.length > 0 && !selectedStatuses.includes(b.status)) return false
      if (selectedCarIds.length > 0 && !selectedCarIds.includes(String(b.car_id))) return false
      return true
    })
  }, [bookingsQuery.data, selectedStatuses, selectedCarIds])

  const allVisibleSelected =
    visibleBookings.length > 0 && visibleBookings.every((b) => selectedBookingIds.includes(b.id))

  const toggleRow = (id: number) => {
    setSelectedBookingIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const toggleAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(visibleBookings.map((b) => b.id))
      setSelectedBookingIds((prev) => prev.filter((id) => !visibleSet.has(id)))
    } else {
      setSelectedBookingIds(Array.from(new Set([...selectedBookingIds, ...visibleBookings.map((b) => b.id)])))
    }
  }

  const handleExport = async () => {
    setExporting(true)
    try {
      await downloadBookingsCsv({
        q: q || undefined,
        status: selectedStatuses.length === 1 ? selectedStatuses[0] : undefined,
        car_id: selectedCarIds.length === 1 ? selectedCarIds[0] : undefined,
        from: from || undefined,
        to: to || undefined,
      })
      notify('CSV exported.', 'success')
    } catch (err) {
      notify(extractApiError(err).message, 'error')
    } finally {
      setExporting(false)
    }
  }

  const vehicleOptions = (carsQuery.data?.data ?? []).map((c) => ({
    value: String(c.id),
    label: c.name,
  }))

  return (
    <div className="space-y-6">
      <PageMeta title="Bookings — Admin" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-rd-secondary">Reservations</p>
          <h1 className="mt-0.5 font-serif text-3xl font-semibold text-rd-ink">Bookings</h1>
          <p className="mt-1 text-sm text-rd-muted">
            Review guest requests, confirm allocations, and track status history.
          </p>
        </div>
        <button
          type="button"
          disabled={exporting}
          onClick={handleExport}
          className="inline-flex cursor-pointer items-center gap-2 rounded-sm border border-rd-border bg-rd-card px-4 py-2 text-sm font-semibold text-rd-ink transition hover:border-rd-primary hover:text-rd-primary disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          {exporting ? 'Exporting...' : 'Export CSV'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-rd-border bg-rd-card p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-rd-outline" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setPage(1)
            }}
            placeholder="Ref, customer, email, phone..."
            className="w-full rounded-sm border border-rd-border bg-rd-bg py-2 pl-9 pr-3 text-sm text-rd-ink focus:border-rd-primary focus:outline-none"
          />
        </div>

        <MultiSelectDropdown
          label="Statuses"
          options={BOOKING_STATUS_OPTIONS}
          selected={selectedStatuses}
          onChange={(next) => {
            setSelectedStatuses(next)
            setSearchParams(next.length > 0 ? { status: next.join(',') } : {}, { replace: true })
            setPage(1)
          }}
          placeholder="All Statuses"
        />

        <MultiSelectDropdown
          label="Vehicles"
          options={vehicleOptions}
          selected={selectedCarIds}
          onChange={(next) => {
            setSelectedCarIds(next)
            setPage(1)
          }}
          placeholder="All Vehicles"
        />

        <input
          type="date"
          aria-label="Filter from date"
          value={from}
          onChange={(e) => {
            setFrom(e.target.value)
            setPage(1)
          }}
          className="rounded-sm border border-rd-border bg-rd-bg px-3 py-2 text-sm text-rd-ink focus:border-rd-primary focus:outline-none"
        />

        <input
          type="date"
          aria-label="Filter to date"
          value={to}
          onChange={(e) => {
            setTo(e.target.value)
            setPage(1)
          }}
          className="rounded-sm border border-rd-border bg-rd-bg px-3 py-2 text-sm text-rd-ink focus:border-rd-primary focus:outline-none"
        />
      </div>

      {selectedBookingIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rd-primary/40 bg-rd-primary-soft/50 px-4 py-3 text-sm">
          <span className="font-semibold text-rd-primary">
            {selectedBookingIds.length} booking{selectedBookingIds.length === 1 ? '' : 's'} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm bg-rd-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-rd-primary-hover"
            >
              <Download className="h-3.5 w-3.5" />
              Export Filtered CSV
            </button>
            <button
              type="button"
              onClick={() => setSelectedBookingIds([])}
              className="cursor-pointer px-2 py-1 text-xs font-medium text-rd-muted hover:text-rd-ink"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {bookingsQuery.isLoading ? (
        <TableSkeleton />
      ) : bookingsQuery.isError ? (
        <ErrorState message="Failed to load bookings." onRetry={() => bookingsQuery.refetch()} />
      ) : visibleBookings.length === 0 ? (
        <EmptyState title="No bookings match your filters" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-rd-border bg-rd-card">
          <table className="min-w-full divide-y divide-rd-border/70 text-sm">
            <thead className="bg-rd-surface-low text-left text-xs font-semibold uppercase tracking-wide text-rd-muted">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all visible bookings"
                    checked={allVisibleSelected}
                    onChange={toggleAllVisible}
                    className="h-4 w-4 rounded-sm border-rd-border text-rd-primary"
                  />
                </th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Vehicle &amp; Occasion</th>
                <th className="px-4 py-3">Rental Dates</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rd-surface-mid">
              {visibleBookings.map((b) => {
                const isSelected = selectedBookingIds.includes(b.id)
                return (
                  <tr
                    key={b.id}
                    className={`transition ${isSelected ? 'bg-rd-primary-soft/25' : 'hover:bg-rd-surface-low/60'}`}
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Select booking ${b.reference}`}
                        checked={isSelected}
                        onChange={() => toggleRow(b.id)}
                        className="h-4 w-4 rounded-sm border-rd-border text-rd-primary"
                      />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-rd-primary">{b.reference}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-rd-ink">{b.customer_name}</div>
                      <div className="text-xs text-rd-muted">{b.phone}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-rd-ink">{b.car?.name}</div>
                      <div className="text-xs text-rd-muted">
                        {b.occasion?.name ?? '—'}
                        {b.car?.driver?.name ? ` · Driver: ${b.car.driver.name}` : ''}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 text-[11px] text-rd-muted">
                        <MapPin className="h-3 w-3 shrink-0 text-rd-secondary" />
                        <span className="max-w-[220px] truncate" title={b.pickup_address}>
                          {b.pickup_address}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-rd-ink">
                      {formatReadableDate(b.start_date)} – {formatReadableDate(b.end_date)}
                      <div className="font-mono text-[11px] tabular-nums text-rd-muted">
                        {b.slot_name_snapshot && b.rental_days === 1
                          ? `1 pkg (${b.slot_name_snapshot})`
                          : `${b.rental_days} day(s)`}
                        {b.pickup_time
                          ? ` · ${formatTime12h(b.pickup_time)}${b.end_time ? `–${formatTime12h(b.end_time)}` : ''}`
                          : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold tabular-nums text-rd-ink">
                      {formatCurrency(b.total, b.currency)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/admin/bookings/${b.id}`}
                        className="rounded-sm border border-rd-border px-3 py-1.5 text-xs font-semibold text-rd-ink hover:border-rd-primary hover:text-rd-primary"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <PaginationControls
        meta={bookingsQuery.data?.meta}
        onPageChange={setPage}
        onPerPageChange={(next) => {
          setPerPage(next)
          setPage(1)
        }}
        alwaysShow
      />
    </div>
  )
}

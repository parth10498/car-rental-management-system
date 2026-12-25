import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { CalendarCheck, CarFront, Clock, IndianRupee, Mail } from 'lucide-react'
import { fetchAdminDashboard } from '../../api/endpoints'
import { queryKeys } from '../../api/queryKeys'
import { PageMeta } from '../../components/PageMeta'
import { ErrorState, TableSkeleton } from '../../components/StateFeedback'
import { StatusBadge } from '../../components/StatusBadge'
import { formatCurrency, formatReadableDate } from '../../utils/format'

export function AdminDashboardPage() {
  const query = useQuery({
    queryKey: queryKeys.adminDashboard,
    queryFn: fetchAdminDashboard,
  })

  if (query.isLoading) {
    return <TableSkeleton rows={6} />
  }

  if (query.isError || !query.data) {
    return <ErrorState message="Failed to load dashboard metrics." onRetry={() => query.refetch()} />
  }

  const data = query.data

  const cards = [
    { label: 'Active Fleet', value: `${data.counts.published_cars} / ${data.counts.total_cars}`, icon: CarFront },
    { label: 'Pending Requests', value: data.counts.pending_bookings, icon: Clock },
    { label: 'Confirmed Bookings', value: data.counts.confirmed_bookings, icon: CalendarCheck },
    {
      label: 'Confirmed Value (This Month)',
      value: formatCurrency(data.estimated_confirmed_value_month, data.currency),
      icon: IndianRupee,
    },
    { label: 'New Enquiries', value: data.counts.new_enquiries, icon: Mail },
  ]

  return (
    <div className="space-y-8">
      <PageMeta title="Admin Dashboard — RoyalDrive Rentals" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-rd-secondary">Concierge Desk</p>
          <h1 className="mt-0.5 font-serif text-3xl font-semibold text-rd-ink">Operations Overview</h1>
          <p className="mt-1 text-sm text-rd-muted">
            Live fleet readiness, pending booking queue, and upcoming dispatches.
          </p>
        </div>
        <div className="flex gap-2.5">
          <Link
            to="/admin/bookings"
            className="rounded-sm border border-rd-border bg-rd-card px-4 py-2 text-sm font-semibold text-rd-ink transition hover:border-rd-primary hover:text-rd-primary"
          >
            Review Bookings
          </Link>
          <Link
            to="/admin/calendar"
            className="rounded-sm bg-rd-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-rd-primary-hover"
          >
            Open Calendar
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <div key={card.label} className="rounded-xl border border-rd-border bg-rd-card p-5">
              <div className="flex items-center justify-between text-rd-muted">
                <span className="text-xs font-medium">{card.label}</span>
                <Icon className="h-4 w-4 text-rd-secondary" />
              </div>
              <div className="mt-2.5 font-mono text-2xl font-semibold tabular-nums text-rd-ink">
                {card.value}
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-rd-border bg-rd-card p-6">
          <div className="mb-4 flex items-center justify-between border-b border-rd-surface-mid pb-3">
            <h2 className="font-serif text-lg font-semibold text-rd-ink">Recent Pending Requests</h2>
            <Link
              to="/admin/bookings?status=pending"
              className="text-xs font-semibold text-rd-primary hover:underline"
            >
              View all
            </Link>
          </div>
          {data.recent_pending.length === 0 ? (
            <p className="text-sm text-rd-muted">No pending requests in queue.</p>
          ) : (
            <ul className="divide-y divide-rd-surface-mid">
              {data.recent_pending.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <Link
                      to={`/admin/bookings/${b.id}`}
                      className="font-semibold text-rd-ink hover:text-rd-primary"
                    >
                      <span className="font-mono text-xs text-rd-primary">{b.reference}</span> · {b.customer_name}
                    </Link>
                    <p className="text-xs text-rd-muted">
                      {b.car?.name} · {formatReadableDate(b.start_date)} – {formatReadableDate(b.end_date)}
                    </p>
                  </div>
                  <StatusBadge status={b.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-rd-border bg-rd-card p-6">
          <div className="mb-4 flex items-center justify-between border-b border-rd-surface-mid pb-3">
            <h2 className="font-serif text-lg font-semibold text-rd-ink">Upcoming Confirmed Pickups</h2>
            <Link to="/admin/calendar" className="text-xs font-semibold text-rd-primary hover:underline">
              Calendar
            </Link>
          </div>
          {data.upcoming_pickups.length === 0 ? (
            <p className="text-sm text-rd-muted">No upcoming confirmed pickups.</p>
          ) : (
            <ul className="divide-y divide-rd-surface-mid">
              {data.upcoming_pickups.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <Link
                      to={`/admin/bookings/${b.id}`}
                      className="font-semibold text-rd-ink hover:text-rd-primary"
                    >
                      {b.car?.name} · {b.customer_name}
                    </Link>
                    <p className="text-xs text-rd-muted">
                      <span className="font-mono">{b.reference}</span> · Pickup {formatReadableDate(b.start_date)}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-rd-ink">
                    {formatCurrency(b.total, b.currency)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

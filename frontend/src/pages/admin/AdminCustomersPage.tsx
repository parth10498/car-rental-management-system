import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { fetchAdminCustomers } from '../../api/endpoints'
import { queryKeys } from '../../api/queryKeys'
import { PageMeta } from '../../components/PageMeta'
import { PaginationControls } from '../../components/PaginationControls'
import { EmptyState, ErrorState, TableSkeleton } from '../../components/StateFeedback'
import { formatCurrency, formatReadableDate } from '../../utils/format'

export function AdminCustomersPage() {
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)

  const query = useQuery({
    queryKey: queryKeys.adminCustomers({ q: q || undefined, page, per_page: perPage }),
    queryFn: () => fetchAdminCustomers({ q: q || undefined, page, per_page: perPage }),
  })

  return (
    <div className="space-y-6">
      <PageMeta title="Customers — Admin" />
      <div>
        <h1 className="font-serif text-2xl font-bold text-stone-900">Booking Contacts</h1>
        <p className="text-sm text-stone-600">Aggregated contact history across submitted bookings.</p>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setPage(1)
          }}
          placeholder="Search by customer name, email, or phone..."
          className="w-full rounded-lg border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm"
        />
      </div>

      {query.isLoading ? (
        <TableSkeleton />
      ) : query.isError ? (
        <ErrorState message="Failed to load customer summary." onRetry={() => query.refetch()} />
      ) : (query.data?.data.length ?? 0) === 0 ? (
        <EmptyState title="No customer contacts found" />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-stone-200 text-sm">
            <thead className="bg-stone-50 text-left text-xs font-semibold uppercase text-stone-600">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Bookings</th>
                <th className="px-4 py-3">Confirmed</th>
                <th className="px-4 py-3">Confirmed Value</th>
                <th className="px-4 py-3">Latest Rental</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {query.data!.data.map((c) => (
                <tr key={c.email}>
                  <td className="px-4 py-3 font-medium text-stone-900">{c.customer_name}</td>
                  <td className="px-4 py-3 text-stone-700">{c.email}</td>
                  <td className="px-4 py-3 text-stone-700">{c.phone}</td>
                  <td className="px-4 py-3 text-stone-700">{c.bookings_count}</td>
                  <td className="px-4 py-3 text-stone-700">{c.confirmed_count}</td>
                  <td className="px-4 py-3 font-semibold text-stone-900">{formatCurrency(c.confirmed_total)}</td>
                  <td className="px-4 py-3 text-xs text-stone-600">{formatReadableDate(c.latest_rental_date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <PaginationControls
        meta={query.data?.meta}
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

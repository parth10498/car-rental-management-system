import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { downloadBookingsCsv, fetchAdminCars, fetchAdminReports } from '../../api/endpoints'
import { extractApiError } from '../../api/client'
import { queryKeys } from '../../api/queryKeys'
import { PageMeta } from '../../components/PageMeta'
import { ErrorState, TableSkeleton } from '../../components/StateFeedback'
import { useToast } from '../../components/ToastContext'
import { addDaysToYmd, formatCurrency, todayBusinessDate } from '../../utils/format'

export function AdminReportsPage() {
  const { notify } = useToast()
  const today = todayBusinessDate('Asia/Kolkata')

  const [from, setFrom] = useState(`${today.slice(0, 7)}-01`)
  const [to, setTo] = useState(addDaysToYmd(today, 30))
  const [carId, setCarId] = useState('')
  const [exporting, setExporting] = useState(false)

  const carsQuery = useQuery({
    queryKey: queryKeys.adminCars({ per_page: 50 }),
    queryFn: () => fetchAdminCars({ per_page: 50 }),
  })

  const reportsQuery = useQuery({
    queryKey: queryKeys.adminReports({ from, to, car_id: carId || undefined }),
    queryFn: () => fetchAdminReports({ from, to, car_id: carId || undefined }),
  })

  const handleExport = async () => {
    setExporting(true)
    try {
      await downloadBookingsCsv({ from, to, car_id: carId || undefined })
      notify('Bookings CSV downloaded.', 'success')
    } catch (err) {
      notify(extractApiError(err).message, 'error')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageMeta title="Reports — Admin" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-stone-900">Utilization &amp; Booking Reports</h1>
          <p className="text-sm text-stone-600">Analyze booking status mix, fleet utilization, and confirmed value.</p>
        </div>
        <button
          type="button"
          disabled={exporting}
          onClick={handleExport}
          className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          {exporting ? 'Exporting...' : 'Export Filtered CSV'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-stone-200 bg-white p-4 sm:grid-cols-3">
        <div>
          <label htmlFor="rep-from" className="block text-xs font-semibold text-stone-700">From</label>
          <input id="rep-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="rep-to" className="block text-xs font-semibold text-stone-700">To</label>
          <input id="rep-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label htmlFor="rep-car" className="block text-xs font-semibold text-stone-700">Vehicle</label>
          <select id="rep-car" value={carId} onChange={(e) => setCarId(e.target.value)} className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm">
            <option value="">All Vehicles</option>
            {(carsQuery.data?.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      {reportsQuery.isLoading ? (
        <TableSkeleton />
      ) : reportsQuery.isError || !reportsQuery.data ? (
        <ErrorState message="Failed to load report metrics." onRetry={() => reportsQuery.refetch()} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <span className="text-xs font-medium text-stone-500">Total Bookings in Period</span>
              <div className="mt-2 text-2xl font-bold text-stone-900">{reportsQuery.data.total_bookings}</div>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <span className="text-xs font-medium text-stone-500">Confirmed Booking Value</span>
              <div className="mt-2 text-2xl font-bold text-stone-900">
                {formatCurrency(reportsQuery.data.confirmed_booking_value, reportsQuery.data.currency)}
              </div>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <span className="text-xs font-medium text-stone-500">Reporting Window</span>
              <div className="mt-2 text-2xl font-bold text-stone-900">{reportsQuery.data.period.days} days</div>
            </div>
          </div>

          <p className="text-xs text-stone-500">{reportsQuery.data.note}</p>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-stone-200 bg-white p-6">
              <h2 className="text-base font-semibold text-stone-900">Status Breakdown</h2>
              <div className="mt-4 space-y-2 text-sm">
                {Object.entries(reportsQuery.data.status_breakdown).map(([statusKey, info]) => (
                  <div key={statusKey} className="flex items-center justify-between rounded-lg bg-stone-50 px-3 py-2">
                    <span className="font-medium capitalize text-stone-800">{statusKey} ({info.count})</span>
                    <span className="font-semibold text-stone-900">
                      {formatCurrency(info.total_value, reportsQuery.data.currency)}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-6">
              <h2 className="text-base font-semibold text-stone-900">Fleet Utilization</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="border-b border-stone-200 text-left text-xs uppercase text-stone-500">
                    <tr>
                      <th className="py-2">Vehicle</th>
                      <th className="py-2">Booked Days</th>
                      <th className="py-2 text-right">Utilization</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {reportsQuery.data.utilization.map((u) => (
                      <tr key={u.car_id}>
                        <td className="py-2.5 font-medium text-stone-900">{u.car_name}</td>
                        <td className="py-2.5 text-stone-600">{u.booked_days} / {u.window_days}</td>
                        <td className="py-2.5 text-right font-semibold text-stone-900">{u.utilization_percent}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  )
}

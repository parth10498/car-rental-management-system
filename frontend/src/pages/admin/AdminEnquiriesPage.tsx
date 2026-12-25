import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAdminEnquiries, updateAdminEnquiry } from '../../api/endpoints'
import { extractApiError } from '../../api/client'
import { queryKeys } from '../../api/queryKeys'
import { PageMeta } from '../../components/PageMeta'
import { PaginationControls } from '../../components/PaginationControls'
import { EmptyState, ErrorState, TableSkeleton } from '../../components/StateFeedback'
import { StatusBadge } from '../../components/StatusBadge'
import { useToast } from '../../components/ToastContext'
import type { EnquiryStatus } from '../../types/api'

export function AdminEnquiriesPage() {
  const queryClient = useQueryClient()
  const { notify } = useToast()
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)

  const query = useQuery({
    queryKey: queryKeys.adminEnquiries({ status: status || undefined, page, per_page: perPage }),
    queryFn: () => fetchAdminEnquiries({ status: status || undefined, page, per_page: perPage }),
  })

  const mutation = useMutation({
    mutationFn: ({ id, nextStatus }: { id: number; nextStatus: EnquiryStatus }) =>
      updateAdminEnquiry(id, nextStatus),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-enquiries'] })
      queryClient.invalidateQueries({ queryKey: queryKeys.adminDashboard })
      notify('Enquiry status updated.', 'success')
    },
    onError: (err) => notify(extractApiError(err).message, 'error'),
  })

  return (
    <div className="space-y-6">
      <PageMeta title="Enquiries — Admin" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-stone-900">Contact Enquiries</h1>
          <p className="text-sm text-stone-600">Track incoming contact messages and mark them read or resolved.</p>
        </div>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
          }}
          className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="new">New</option>
          <option value="read">Read</option>
          <option value="resolved">Resolved</option>
        </select>
      </div>

      {query.isLoading ? (
        <TableSkeleton />
      ) : query.isError ? (
        <ErrorState message="Failed to load enquiries." onRetry={() => query.refetch()} />
      ) : (query.data?.data.length ?? 0) === 0 ? (
        <EmptyState title="No enquiries found" />
      ) : (
        <div className="space-y-3">
          {query.data!.data.map((enq) => (
            <div key={enq.id} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-semibold text-stone-900">{enq.name}</h2>
                    <StatusBadge status={enq.status} />
                  </div>
                  <p className="text-xs text-stone-500">
                    {enq.email} {enq.phone ? `· ${enq.phone}` : ''} · {new Date(enq.created_at).toLocaleString()}
                  </p>
                </div>

                <div className="flex gap-2">
                  {enq.status === 'new' && (
                    <button
                      type="button"
                      onClick={() => mutation.mutate({ id: enq.id, nextStatus: 'read' })}
                      className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-50"
                    >
                      Mark Read
                    </button>
                  )}
                  {enq.status !== 'resolved' && (
                    <button
                      type="button"
                      onClick={() => mutation.mutate({ id: enq.id, nextStatus: 'resolved' })}
                      className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                    >
                      Mark Resolved
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-3 text-sm text-stone-700">{enq.message}</p>
            </div>
          ))}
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

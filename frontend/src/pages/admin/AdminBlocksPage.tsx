import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Trash2 } from 'lucide-react'
import { createAdminBlock, deleteAdminBlock, fetchAdminBlocks, fetchAdminCars } from '../../api/endpoints'
import { extractApiError } from '../../api/client'
import { queryKeys } from '../../api/queryKeys'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { PageMeta } from '../../components/PageMeta'
import { PaginationControls } from '../../components/PaginationControls'
import { EmptyState, ErrorState, TableSkeleton } from '../../components/StateFeedback'
import { useToast } from '../../components/ToastContext'
import { availabilityBlockSchema, type AvailabilityBlockFormValues } from '../../schemas/forms'
import type { AvailabilityBlock } from '../../types/api'
import { formatReadableDate, todayBusinessDate } from '../../utils/format'

export function AdminBlocksPage() {
  const queryClient = useQueryClient()
  const { notify } = useToast()
  const today = todayBusinessDate('Asia/Kolkata')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [deleteTarget, setDeleteTarget] = useState<AvailabilityBlock | null>(null)

  const carsQuery = useQuery({
    queryKey: queryKeys.adminCars({ per_page: 50 }),
    queryFn: () => fetchAdminCars({ per_page: 50 }),
  })

  const blocksQuery = useQuery({
    queryKey: queryKeys.adminBlocks({ page, per_page: perPage }),
    queryFn: () => fetchAdminBlocks({ page, per_page: perPage }),
  })

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AvailabilityBlockFormValues>({
    resolver: zodResolver(availabilityBlockSchema) as never,
    defaultValues: { car_id: 0, start_date: today, end_date: today, reason: '' },
  })

  const onSubmit = async (values: AvailabilityBlockFormValues) => {
    try {
      await createAdminBlock(values)
      queryClient.invalidateQueries({ queryKey: ['admin-blocks'] })
      queryClient.invalidateQueries({ queryKey: ['admin-calendar'] })
      notify('Availability block created.', 'success')
      reset({ car_id: 0, start_date: today, end_date: today, reason: '' })
    } catch (err) {
      notify(extractApiError(err).message, 'error')
    }
  }

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteAdminBlock(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-blocks'] })
      queryClient.invalidateQueries({ queryKey: ['admin-calendar'] })
      setDeleteTarget(null)
      notify('Availability block removed.', 'success')
    },
    onError: (err) => {
      setDeleteTarget(null)
      notify(extractApiError(err).message, 'error')
    },
  })

  return (
    <div className="space-y-6">
      <PageMeta title="Blocked Dates — Admin" />
      <h1 className="font-serif text-2xl font-bold text-stone-900">Maintenance &amp; Unavailable Blocks</h1>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-stone-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
      >
        <div>
          <label htmlFor="block-car" className="block text-xs font-semibold text-stone-700">Vehicle *</label>
          <select id="block-car" {...register('car_id')} className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm">
            <option value="">Select car...</option>
            {(carsQuery.data?.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          {errors.car_id && <p className="mt-1 text-xs text-rose-600">{errors.car_id.message}</p>}
        </div>

        <div>
          <label htmlFor="block-start" className="block text-xs font-semibold text-stone-700">Start Date *</label>
          <input id="block-start" type="date" min={today} {...register('start_date')} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          {errors.start_date && <p className="mt-1 text-xs text-rose-600">{errors.start_date.message}</p>}
        </div>

        <div>
          <label htmlFor="block-end" className="block text-xs font-semibold text-stone-700">End Date *</label>
          <input id="block-end" type="date" min={today} {...register('end_date')} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          {errors.end_date && <p className="mt-1 text-xs text-rose-600">{errors.end_date.message}</p>}
        </div>

        <div>
          <label htmlFor="block-reason" className="block text-xs font-semibold text-stone-700">Reason *</label>
          <input id="block-reason" {...register('reason')} placeholder="e.g. Scheduled service" className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          {errors.reason && <p className="mt-1 text-xs text-rose-600">{errors.reason.message}</p>}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          {isSubmitting ? 'Blocking...' : 'Block Dates'}
        </button>
      </form>

      {blocksQuery.isLoading ? (
        <TableSkeleton />
      ) : blocksQuery.isError ? (
        <ErrorState message="Failed to load availability blocks." onRetry={() => blocksQuery.refetch()} />
      ) : (blocksQuery.data?.data.length ?? 0) === 0 ? (
        <EmptyState title="No maintenance blocks scheduled" />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-stone-200 text-sm">
            <thead className="bg-stone-50 text-left text-xs font-semibold uppercase text-stone-600">
              <tr>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Dates (Inclusive)</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Created By</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {blocksQuery.data!.data.map((block) => (
                <tr key={block.id}>
                  <td className="px-4 py-3 font-medium text-stone-900">{block.car?.name}</td>
                  <td className="px-4 py-3 text-stone-700">
                    {formatReadableDate(block.start_date)} – {formatReadableDate(block.end_date)}
                  </td>
                  <td className="px-4 py-3 text-stone-700">{block.reason}</td>
                  <td className="px-4 py-3 text-xs text-stone-500">{block.created_by?.name ?? 'System'}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(block)}
                      aria-label="Remove block"
                      className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <PaginationControls
        meta={blocksQuery.data?.meta}
        onPageChange={setPage}
        onPerPageChange={(next) => {
          setPerPage(next)
          setPage(1)
        }}
        alwaysShow
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Availability Block"
        description={`Release blocked dates (${deleteTarget?.start_date} to ${deleteTarget?.end_date}) for ${deleteTarget?.car?.name}?`}
        confirmLabel="Remove Block"
        tone="danger"
        isSubmitting={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  )
}

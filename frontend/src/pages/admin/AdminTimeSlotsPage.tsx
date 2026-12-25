import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Clock, Pencil, Plus, Trash2, X } from 'lucide-react'
import {
  createAdminTimeSlot,
  deleteAdminTimeSlot,
  fetchAdminTimeSlots,
  updateAdminTimeSlot,
} from '../../api/endpoints'
import { extractApiError } from '../../api/client'
import { queryKeys } from '../../api/queryKeys'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { PageMeta } from '../../components/PageMeta'
import { PaginationControls } from '../../components/PaginationControls'
import { EmptyState, ErrorState, TableSkeleton } from '../../components/StateFeedback'
import { useToast } from '../../components/ToastContext'
import { useClientPagination } from '../../hooks/useClientPagination'
import { timeSlotSchema, type TimeSlotFormValues } from '../../schemas/forms'
import type { TimeSlot } from '../../types/api'

const defaultValues: TimeSlotFormValues = {
  name: '',
  hours: 4,
  slug: '',
  sort_order: 4,
  is_active: true,
}

export function AdminTimeSlotsPage() {
  const queryClient = useQueryClient()
  const { notify } = useToast()

  const [editingSlot, setEditingSlot] = useState<TimeSlot | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<TimeSlot | null>(null)

  const slotsQuery = useQuery({
    queryKey: queryKeys.adminTimeSlots,
    queryFn: fetchAdminTimeSlots,
  })

  const {
    pagedItems: pagedSlots,
    meta: slotsMeta,
    setPage,
    setPerPage,
  } = useClientPagination(slotsQuery.data ?? [], 10)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TimeSlotFormValues>({
    resolver: zodResolver(timeSlotSchema) as never,
    defaultValues,
  })

  const invalidateSlots = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.adminTimeSlots })
    queryClient.invalidateQueries({ queryKey: queryKeys.timeSlots })
    queryClient.invalidateQueries({ queryKey: ['admin-cars'] })
  }

  const startEdit = (slot: TimeSlot) => {
    setEditingSlot(slot)
    reset({
      name: slot.name,
      hours: slot.hours,
      slug: slot.slug,
      sort_order: slot.sort_order,
      is_active: slot.is_active,
    })
  }

  const cancelEdit = () => {
    setEditingSlot(null)
    reset(defaultValues)
  }

  const onSubmit = async (values: TimeSlotFormValues) => {
    const payload = {
      ...values,
      slug: values.slug || undefined,
    }

    try {
      if (editingSlot) {
        await updateAdminTimeSlot(editingSlot.id, payload)
        notify('Time slot updated.', 'success')
        cancelEdit()
      } else {
        await createAdminTimeSlot(payload)
        notify('Time slot created.', 'success')
        reset(defaultValues)
      }
      invalidateSlots()
    } catch (err) {
      const apiErr = extractApiError(err)
      if (apiErr.errors) {
        Object.entries(apiErr.errors).forEach(([field, msgs]) => {
          if (field in values) {
            setError(field as keyof TimeSlotFormValues, { message: msgs[0] })
          }
        })
      }
      notify(apiErr.message, 'error')
    }
  }

  const toggleMutation = useMutation({
    mutationFn: (slot: TimeSlot) => updateAdminTimeSlot(slot.id, { is_active: !slot.is_active }),
    onSuccess: () => {
      invalidateSlots()
      notify('Time slot status updated.', 'success')
    },
    onError: (err) => notify(extractApiError(err).message, 'error'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteAdminTimeSlot(id),
    onSuccess: () => {
      invalidateSlots()
      setDeleteTarget(null)
      notify('Time slot deleted.', 'success')
    },
    onError: (err) => {
      setDeleteTarget(null)
      notify(extractApiError(err).message, 'error')
    },
  })

  return (
    <div className="space-y-6">
      <PageMeta title="Time Slots — Admin" />

      <div>
        <h1 className="font-serif text-2xl font-bold text-stone-900">Vehicle Time Slots</h1>
        <p className="mt-1 text-sm text-stone-600">
          Configure dynamic hour packages (e.g. 3 Hours, 6 Hours, 12 Hours, 24 Hours) that can be assigned to fleet vehicles.
        </p>
      </div>

      {/* Add / Edit Time Slot Form */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-stone-900">
            {editingSlot ? `Edit Slot: ${editingSlot.name}` : 'Add New Time Slot'}
          </h2>
          {editingSlot && (
            <button
              type="button"
              onClick={cancelEdit}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              <X className="h-3.5 w-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="slot-hours" className="block text-xs font-semibold text-stone-700">
              Duration (Hours) *
            </label>
            <input
              id="slot-hours"
              type="number"
              min={1}
              max={720}
              {...register('hours', {
                onChange: (e) => {
                  const hrs = Number(e.target.value)
                  if (!editingSlot && hrs > 0) {
                    setValue('name', `${hrs} Hours`)
                    setValue('sort_order', hrs)
                  }
                },
              })}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
            {errors.hours && <p className="mt-1 text-xs text-rose-600">{errors.hours.message}</p>}
          </div>

          <div>
            <label htmlFor="slot-name" className="block text-xs font-semibold text-stone-700">
              Display Label *
            </label>
            <input
              id="slot-name"
              {...register('name')}
              placeholder="e.g. 6 Hours"
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
          </div>

          <div>
            <label htmlFor="slot-slug" className="block text-xs font-semibold text-stone-700">
              Slug (optional)
            </label>
            <input
              id="slot-slug"
              {...register('slug')}
              placeholder="6-hours"
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
            {errors.slug && <p className="mt-1 text-xs text-rose-600">{errors.slug.message}</p>}
          </div>

          <div>
            <label htmlFor="slot-order" className="block text-xs font-semibold text-stone-700">
              Sort Order
            </label>
            <input
              id="slot-order"
              type="number"
              min={0}
              {...register('sort_order')}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-sm font-medium text-stone-800">
              <input
                type="checkbox"
                {...register('is_active')}
                className="h-4 w-4 rounded border-stone-300"
              />
              Active
            </label>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {isSubmitting ? 'Saving...' : editingSlot ? 'Save Changes' : 'Add Time Slot'}
          </button>
        </div>
      </form>

      {/* Time Slots Table */}
      {slotsQuery.isLoading ? (
        <TableSkeleton rows={4} />
      ) : slotsQuery.isError ? (
        <ErrorState
          message={extractApiError(slotsQuery.error).message}
          onRetry={() => slotsQuery.refetch()}
        />
      ) : (slotsQuery.data?.length ?? 0) === 0 ? (
        <EmptyState
          title="No time slots configured"
          description="Add rental hour packages above such as 3 Hours, 6 Hours, 12 Hours, or 24 Hours."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase text-stone-500">
              <tr>
                <th className="px-4 py-3">Time Slot</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Assigned Cars</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {pagedSlots.map((slot) => (
                <tr key={slot.id} className="hover:bg-stone-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 font-medium text-stone-900">
                      <Clock className="h-4 w-4 text-amber-700" />
                      <span>{slot.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium text-stone-800">{slot.hours} hrs</td>
                  <td className="px-4 py-3 font-mono text-xs text-stone-500">{slot.slug}</td>
                  <td className="px-4 py-3 text-stone-700">{slot.cars_count ?? 0}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleMutation.mutate(slot)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        slot.is_active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-stone-100 text-stone-500'
                      }`}
                    >
                      {slot.is_active ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(slot)}
                        aria-label={`Edit ${slot.name}`}
                        className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-100"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(slot)}
                        aria-label={`Delete ${slot.name}`}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <PaginationControls
        meta={slotsMeta}
        onPageChange={setPage}
        onPerPageChange={setPerPage}
        alwaysShow
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Time Slot?"
        description={`Delete "${deleteTarget?.name}"? Slots currently assigned to vehicles or bookings cannot be deleted.`}
        confirmLabel="Delete"
        tone="danger"
        isSubmitting={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  )
}

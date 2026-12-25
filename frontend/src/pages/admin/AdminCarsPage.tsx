import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Archive, Edit, Plus, Search, Star } from 'lucide-react'
import {
  archiveAdminCar,
  fetchAdminCars,
  fetchAdminCategories,
  updateAdminCar,
} from '../../api/endpoints'
import { extractApiError } from '../../api/client'
import { queryKeys } from '../../api/queryKeys'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { MultiSelectDropdown } from '../../components/MultiSelectDropdown'
import { PageMeta } from '../../components/PageMeta'
import { PaginationControls } from '../../components/PaginationControls'
import { EmptyState, ErrorState, TableSkeleton } from '../../components/StateFeedback'
import { StatusBadge } from '../../components/StatusBadge'
import { useToast } from '../../components/ToastContext'
import type { Car } from '../../types/api'
import { formatCurrency } from '../../utils/format'

const STATUS_OPTIONS = [
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Draft' },
  { value: 'archived', label: 'Archived' },
]

export function AdminCarsPage() {
  const queryClient = useQueryClient()
  const { notify } = useToast()

  const [q, setQ] = useState('')
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([])
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [includeArchived, setIncludeArchived] = useState(false)
  const [selectedCarIds, setSelectedCarIds] = useState<number[]>([])
  const [bulkBusy, setBulkBusy] = useState(false)
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [archiveTarget, setArchiveTarget] = useState<Car | null>(null)

  const categoriesQuery = useQuery({
    queryKey: queryKeys.adminCategories,
    queryFn: fetchAdminCategories,
  })

  const shouldIncludeArchived = includeArchived || selectedStatuses.includes('archived')
  const params = {
    q: q || undefined,
    status: selectedStatuses.length === 1 ? selectedStatuses[0] : undefined,
    include_archived: shouldIncludeArchived ? 1 : undefined,
    page,
    per_page: perPage,
  }

  const carsQuery = useQuery({
    queryKey: queryKeys.adminCars(params),
    queryFn: () => fetchAdminCars(params),
  })

  const filteredCars = useMemo(() => {
    const list = carsQuery.data?.data ?? []
    return list.filter((car) => {
      if (selectedStatuses.length > 0 && !selectedStatuses.includes(car.status)) return false
      if (selectedCategories.length > 0 && !selectedCategories.includes(String(car.category_id))) return false
      return true
    })
  }, [carsQuery.data, selectedStatuses, selectedCategories])

  const allVisibleSelected =
    filteredCars.length > 0 && filteredCars.every((c) => selectedCarIds.includes(c.id))

  const toggleRow = (id: number) => {
    setSelectedCarIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const toggleAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(filteredCars.map((c) => c.id))
      setSelectedCarIds((prev) => prev.filter((id) => !visibleSet.has(id)))
    } else {
      setSelectedCarIds(Array.from(new Set([...selectedCarIds, ...filteredCars.map((c) => c.id)])))
    }
  }

  const toggleMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Record<string, unknown> }) => updateAdminCar(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-cars'] })
      queryClient.invalidateQueries({ queryKey: ['public-cars'] })
      notify('Vehicle updated.', 'success')
    },
    onError: (err) => notify(extractApiError(err).message, 'error'),
  })

  const archiveMutation = useMutation({
    mutationFn: (id: number) => archiveAdminCar(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-cars'] })
      queryClient.invalidateQueries({ queryKey: ['public-cars'] })
      setArchiveTarget(null)
      notify('Vehicle archived safely.', 'success')
    },
    onError: (err) => notify(extractApiError(err).message, 'error'),
  })

  const applyBulkUpdate = async (payload: Record<string, unknown>, label: string) => {
    const actionable = selectedCarIds.filter((id) => {
      const match = (carsQuery.data?.data ?? []).find((c) => c.id === id)
      return !match || match.status !== 'archived'
    })
    if (actionable.length === 0) return

    setBulkBusy(true)
    try {
      await Promise.all(actionable.map((id) => updateAdminCar(id, payload)))
      queryClient.invalidateQueries({ queryKey: ['admin-cars'] })
      queryClient.invalidateQueries({ queryKey: ['public-cars'] })
      notify(`${label} (${actionable.length} vehicle${actionable.length === 1 ? '' : 's'}).`, 'success')
      setSelectedCarIds([])
    } catch (err) {
      notify(extractApiError(err).message, 'error')
    } finally {
      setBulkBusy(false)
    }
  }

  const categoryOptions = (categoriesQuery.data ?? []).map((c) => ({
    value: String(c.id),
    label: c.name,
  }))

  return (
    <div className="space-y-6">
      <PageMeta title="Manage Fleet — Admin" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-rd-secondary">Catalog</p>
          <h1 className="mt-0.5 font-serif text-3xl font-semibold text-rd-ink">Fleet Management</h1>
          <p className="mt-1 text-sm text-rd-muted">
            Manage vehicles, publish status, featured highlights, and pricing.
          </p>
        </div>
        <Link
          to="/admin/cars/new"
          className="inline-flex items-center gap-2 rounded-sm bg-rd-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rd-primary-hover"
        >
          <Plus className="h-4 w-4" />
          Add Vehicle
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-rd-border bg-rd-card p-4 md:grid-cols-12 md:items-center">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-rd-outline" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setPage(1)
            }}
            placeholder="Search by name, make, model..."
            className="w-full rounded-sm border border-rd-border bg-rd-bg py-2 pl-9 pr-3 text-sm text-rd-ink focus:border-rd-primary focus:outline-none"
          />
        </div>

        <div className="md:col-span-3">
          <MultiSelectDropdown
            label="Categories"
            options={categoryOptions}
            selected={selectedCategories}
            onChange={(next) => {
              setSelectedCategories(next)
              setPage(1)
            }}
            placeholder="All Categories"
          />
        </div>

        <div className="md:col-span-2">
          <MultiSelectDropdown
            label="Statuses"
            options={STATUS_OPTIONS}
            selected={selectedStatuses}
            onChange={(next) => {
              setSelectedStatuses(next)
              setPage(1)
            }}
            placeholder="All Statuses"
          />
        </div>

        <label className="flex items-center gap-2 text-xs font-medium text-rd-muted md:col-span-2 md:justify-end">
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={(e) => setIncludeArchived(e.target.checked)}
            className="h-4 w-4 rounded-sm border-rd-border text-rd-primary"
          />
          Include Archived
        </label>
      </div>

      {selectedCarIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rd-primary/40 bg-rd-primary-soft/50 px-4 py-3 text-sm">
          <span className="font-semibold text-rd-primary">
            {selectedCarIds.length} vehicle{selectedCarIds.length === 1 ? '' : 's'} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => applyBulkUpdate({ status: 'published' }, 'Published')}
              className="cursor-pointer rounded-sm bg-rd-tertiary px-3 py-1.5 text-xs font-semibold text-white hover:bg-rd-tertiary-hover disabled:opacity-50"
            >
              Publish Selected
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => applyBulkUpdate({ status: 'draft' }, 'Moved to draft')}
              className="cursor-pointer rounded-sm border border-rd-border bg-rd-card px-3 py-1.5 text-xs font-semibold text-rd-ink hover:border-rd-primary disabled:opacity-50"
            >
              Set Draft
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => applyBulkUpdate({ is_featured: true }, 'Marked featured')}
              className="cursor-pointer rounded-sm border border-rd-secondary bg-rd-card px-3 py-1.5 text-xs font-semibold text-rd-secondary hover:bg-rd-secondary-soft/40 disabled:opacity-50"
            >
              Feature Selected
            </button>
            <button
              type="button"
              onClick={() => setSelectedCarIds([])}
              className="cursor-pointer px-2 py-1 text-xs font-medium text-rd-muted hover:text-rd-ink"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {carsQuery.isLoading ? (
        <TableSkeleton />
      ) : carsQuery.isError ? (
        <ErrorState message="Failed to load fleet list." onRetry={() => carsQuery.refetch()} />
      ) : filteredCars.length === 0 ? (
        <EmptyState title="No cars found" description="Add your first vehicle or clear active filters." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-rd-border bg-rd-card">
          <table className="min-w-full divide-y divide-rd-border/70 text-sm">
            <thead className="bg-rd-surface-low text-left text-xs font-semibold uppercase tracking-wide text-rd-muted">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all visible vehicles"
                    checked={allVisibleSelected}
                    onChange={toggleAllVisible}
                    className="h-4 w-4 rounded-sm border-rd-border text-rd-primary"
                  />
                </th>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Daily Rate</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Featured</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rd-surface-mid">
              {filteredCars.map((car) => {
                const isSelected = selectedCarIds.includes(car.id)
                return (
                  <tr
                    key={car.id}
                    className={`transition ${isSelected ? 'bg-rd-primary-soft/25' : 'hover:bg-rd-surface-low/60'}`}
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ${car.name}`}
                        checked={isSelected}
                        onChange={() => toggleRow(car.id)}
                        className="h-4 w-4 rounded-sm border-rd-border text-rd-primary"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-rd-ink">{car.name}</div>
                      <div className="text-xs text-rd-muted">
                        {car.make} {car.model} · {car.seats} seats
                      </div>
                    </td>
                    <td className="px-4 py-3 text-rd-muted">{car.category?.name ?? '—'}</td>
                    <td className="px-4 py-3 font-mono font-semibold tabular-nums text-rd-ink">
                      {formatCurrency(car.daily_rate)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={car.status} />
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={car.status === 'archived'}
                        onClick={() =>
                          toggleMutation.mutate({ id: car.id, payload: { is_featured: !car.is_featured } })
                        }
                        aria-label={`Toggle featured for ${car.name}`}
                        className={`rounded-sm p-1.5 transition ${
                          car.is_featured
                            ? 'bg-rd-secondary-soft/60 text-rd-secondary'
                            : 'text-rd-outline hover:bg-rd-surface-mid'
                        }`}
                      >
                        <Star className="h-4 w-4 fill-current" />
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        {car.status !== 'archived' && (
                          <button
                            type="button"
                            onClick={() =>
                              toggleMutation.mutate({
                                id: car.id,
                                payload: { status: car.status === 'published' ? 'draft' : 'published' },
                              })
                            }
                            className="rounded-sm border border-rd-border px-2.5 py-1 text-xs font-medium text-rd-ink hover:border-rd-primary hover:text-rd-primary"
                          >
                            {car.status === 'published' ? 'Unpublish' : 'Publish'}
                          </button>
                        )}
                        <Link
                          to={`/admin/cars/${car.id}/edit`}
                          className="inline-flex items-center gap-1 rounded-sm border border-rd-border px-2.5 py-1 text-xs font-medium text-rd-ink hover:border-rd-primary hover:text-rd-primary"
                        >
                          <Edit className="h-3.5 w-3.5" />
                          Edit
                        </Link>
                        {car.status !== 'archived' && (
                          <button
                            type="button"
                            onClick={() => setArchiveTarget(car)}
                            className="inline-flex items-center gap-1 rounded-sm border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                          >
                            <Archive className="h-3.5 w-3.5" />
                            Archive
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <PaginationControls
        meta={carsQuery.data?.meta}
        onPageChange={setPage}
        onPerPageChange={(next) => {
          setPerPage(next)
          setPage(1)
        }}
        alwaysShow
      />

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title="Archive Vehicle"
        description={`Archive "${archiveTarget?.name}"? Archived vehicles are hidden from the public catalog while preserving historical bookings.`}
        confirmLabel="Archive Vehicle"
        tone="danger"
        isSubmitting={archiveMutation.isPending}
        onCancel={() => setArchiveTarget(null)}
        onConfirm={() => archiveTarget && archiveMutation.mutate(archiveTarget.id)}
      />
    </div>
  )
}

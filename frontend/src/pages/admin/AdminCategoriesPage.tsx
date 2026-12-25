import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import {
  createAdminCategory,
  deleteAdminCategory,
  fetchAdminCategories,
  updateAdminCategory,
} from '../../api/endpoints'
import { extractApiError } from '../../api/client'
import { queryKeys } from '../../api/queryKeys'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { PageMeta } from '../../components/PageMeta'
import { PaginationControls } from '../../components/PaginationControls'
import { ErrorState, TableSkeleton } from '../../components/StateFeedback'
import { useToast } from '../../components/ToastContext'
import { useClientPagination } from '../../hooks/useClientPagination'
import type { Category } from '../../types/api'

export function AdminCategoriesPage() {
  const queryClient = useQueryClient()
  const { notify } = useToast()

  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [description, setDescription] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null)

  const query = useQuery({ queryKey: queryKeys.adminCategories, queryFn: fetchAdminCategories })
  const { pagedItems: pagedCategories, meta, setPage, setPerPage } = useClientPagination(query.data ?? [], 10)

  const createMutation = useMutation({
    mutationFn: () => createAdminCategory({ name, slug: slug || undefined, description: description || null, is_active: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminCategories })
      queryClient.invalidateQueries({ queryKey: queryKeys.categories })
      setName('')
      setSlug('')
      setDescription('')
      notify('Category created.', 'success')
    },
    onError: (err) => notify(extractApiError(err).message, 'error'),
  })

  const toggleMutation = useMutation({
    mutationFn: (cat: Category) => updateAdminCategory(cat.id, { is_active: !cat.is_active }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminCategories })
      queryClient.invalidateQueries({ queryKey: queryKeys.categories })
      notify('Category status updated.', 'success')
    },
    onError: (err) => notify(extractApiError(err).message, 'error'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteAdminCategory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminCategories })
      setDeleteTarget(null)
      notify('Category deleted.', 'success')
    },
    onError: (err) => {
      setDeleteTarget(null)
      notify(extractApiError(err).message, 'error')
    },
  })

  return (
    <div className="space-y-6">
      <PageMeta title="Categories — Admin" />
      <h1 className="font-serif text-2xl font-bold text-stone-900">Vehicle Categories</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          createMutation.mutate()
        }}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-stone-200 bg-white p-5 sm:grid-cols-4 sm:items-end"
      >
        <div>
          <label htmlFor="cat-name" className="block text-xs font-semibold text-stone-700">Name *</label>
          <input
            id="cat-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Limousines"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="cat-slug" className="block text-xs font-semibold text-stone-700">Slug (optional)</label>
          <input
            id="cat-slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="limousines"
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="cat-desc" className="block text-xs font-semibold text-stone-700">Description</label>
          <input
            id="cat-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={createMutation.isPending}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
        >
          <Plus className="h-4 w-4" />
          Add Category
        </button>
      </form>

      {query.isLoading ? (
        <TableSkeleton />
      ) : query.isError ? (
        <ErrorState message="Failed to load categories." onRetry={() => query.refetch()} />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-stone-200 text-sm">
            <thead className="bg-stone-50 text-left text-xs font-semibold uppercase text-stone-600">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Cars</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {pagedCategories.map((cat) => (
                <tr key={cat.id}>
                  <td className="px-4 py-3 font-medium text-stone-900">{cat.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-stone-600">{cat.slug}</td>
                  <td className="px-4 py-3 text-stone-700">{cat.cars_count ?? 0}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleMutation.mutate(cat)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        cat.is_active ? 'bg-emerald-100 text-emerald-900' : 'bg-stone-200 text-stone-700'
                      }`}
                    >
                      {cat.is_active ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(cat)}
                      aria-label={`Delete ${cat.name}`}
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
        meta={meta}
        onPageChange={setPage}
        onPerPageChange={setPerPage}
        alwaysShow
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Category"
        description={`Delete category "${deleteTarget?.name}"? Categories referenced by vehicles cannot be deleted.`}
        confirmLabel="Delete"
        tone="danger"
        isSubmitting={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  )
}

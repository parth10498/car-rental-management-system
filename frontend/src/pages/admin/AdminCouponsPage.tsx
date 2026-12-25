import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Copy, Edit, Plus, Tag, Trash2 } from 'lucide-react'
import {
  createAdminCoupon,
  deleteAdminCoupon,
  fetchAdminCoupons,
  updateAdminCoupon,
} from '../../api/endpoints'
import { extractApiError } from '../../api/client'
import { queryKeys } from '../../api/queryKeys'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { PageMeta } from '../../components/PageMeta'
import { PaginationControls } from '../../components/PaginationControls'
import { EmptyState, ErrorState, TableSkeleton } from '../../components/StateFeedback'
import { useToast } from '../../components/ToastContext'
import { useClientPagination } from '../../hooks/useClientPagination'
import type { Coupon } from '../../types/api'
import { formatCurrency } from '../../utils/format'

interface CouponDraft {
  code: string
  name: string
  description: string
  discount_type: 'percent' | 'fixed'
  discount_value: string
  min_subtotal: string
  max_discount: string
  usage_limit: string
  starts_at: string
  expires_at: string
  is_active: boolean
}

const emptyDraft: CouponDraft = {
  code: '',
  name: '',
  description: '',
  discount_type: 'percent',
  discount_value: '10',
  min_subtotal: '0',
  max_discount: '',
  usage_limit: '',
  starts_at: '',
  expires_at: '',
  is_active: true,
}

export function AdminCouponsPage() {
  const queryClient = useQueryClient()
  const { notify } = useToast()

  const [editing, setEditing] = useState<Coupon | null>(null)
  const [draft, setDraft] = useState<CouponDraft>(emptyDraft)
  const [deleteTarget, setDeleteTarget] = useState<Coupon | null>(null)

  const couponsQuery = useQuery({
    queryKey: queryKeys.adminCoupons,
    queryFn: fetchAdminCoupons,
  })

  const { setPage, setPerPage, pagedItems, meta } = useClientPagination(
    couponsQuery.data ?? [],
    10,
  )

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        code: draft.code.trim().toUpperCase(),
        name: draft.name.trim(),
        description: draft.description.trim() || null,
        discount_type: draft.discount_type,
        discount_value: Number(draft.discount_value),
        min_subtotal: draft.min_subtotal !== '' ? Number(draft.min_subtotal) : 0,
        max_discount: draft.max_discount !== '' ? Number(draft.max_discount) : null,
        usage_limit: draft.usage_limit !== '' ? Number(draft.usage_limit) : null,
        starts_at: draft.starts_at || null,
        expires_at: draft.expires_at || null,
        is_active: draft.is_active,
      }
      return editing ? updateAdminCoupon(editing.id, payload) : createAdminCoupon(payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminCoupons })
      queryClient.invalidateQueries({ queryKey: queryKeys.publicCoupons })
      notify(editing ? 'Coupon updated.' : 'Coupon created.', 'success')
      setEditing(null)
      setDraft(emptyDraft)
    },
    onError: (err) => {
      const apiErr = extractApiError(err)
      const firstFieldErr = apiErr.errors ? Object.values(apiErr.errors).flat()[0] : undefined
      notify(firstFieldErr || apiErr.message, 'error')
    },
  })

  const toggleMutation = useMutation({
    mutationFn: (coupon: Coupon) => updateAdminCoupon(coupon.id, { is_active: !coupon.is_active }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminCoupons })
      queryClient.invalidateQueries({ queryKey: queryKeys.publicCoupons })
      notify('Coupon status updated.', 'success')
    },
    onError: (err) => notify(extractApiError(err).message, 'error'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteAdminCoupon(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminCoupons })
      queryClient.invalidateQueries({ queryKey: queryKeys.publicCoupons })
      setDeleteTarget(null)
      notify('Coupon deleted.', 'success')
    },
    onError: (err) => notify(extractApiError(err).message, 'error'),
  })

  const startEdit = (coupon: Coupon) => {
    setEditing(coupon)
    setDraft({
      code: coupon.code,
      name: coupon.name,
      description: coupon.description ?? '',
      discount_type: coupon.discount_type,
      discount_value: String(coupon.discount_value),
      min_subtotal: String(coupon.min_subtotal ?? '0'),
      max_discount: coupon.max_discount ? String(coupon.max_discount) : '',
      usage_limit: coupon.usage_limit != null ? String(coupon.usage_limit) : '',
      starts_at: coupon.starts_at ?? '',
      expires_at: coupon.expires_at ?? '',
      is_active: coupon.is_active,
    })
  }

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code)
      notify(`Copied ${code}`, 'info')
    } catch {
      notify(code, 'info')
    }
  }

  return (
    <div className="space-y-6">
      <PageMeta title="Coupons & Offers — Admin" />

      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-rd-secondary">Promotions</p>
        <h1 className="mt-0.5 font-serif text-3xl font-semibold text-rd-ink">Coupons &amp; Discount Offers</h1>
        <p className="mt-1 text-sm text-rd-muted">
          Create percentage or flat INR promo codes applied automatically on quotes and bookings (before GST).
        </p>
      </div>

      {/* Create / Edit Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          saveMutation.mutate()
        }}
        className="space-y-4 rounded-xl border border-rd-border bg-rd-card p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-rd-ink">
            <Tag className="h-4 w-4 text-rd-secondary" />
            {editing ? `Edit Coupon: ${editing.code}` : 'Create New Coupon / Offer'}
          </h2>
          {editing && (
            <button
              type="button"
              onClick={() => {
                setEditing(null)
                setDraft(emptyDraft)
              }}
              className="text-xs font-medium text-rd-muted hover:text-rd-ink"
            >
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="coupon-code" className="block text-xs font-semibold text-rd-muted">
              Coupon Code *
            </label>
            <input
              id="coupon-code"
              required
              maxLength={50}
              placeholder="WEDDING10"
              value={draft.code}
              onChange={(e) => setDraft((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))}
              className="mt-1 w-full rounded-sm border border-rd-border bg-rd-bg px-3 py-2 font-mono text-sm uppercase text-rd-ink focus:border-rd-primary focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="coupon-name" className="block text-xs font-semibold text-rd-muted">
              Offer Name *
            </label>
            <input
              id="coupon-name"
              required
              maxLength={120}
              placeholder="Wedding Season 10% Off"
              value={draft.name}
              onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
              className="mt-1 w-full rounded-sm border border-rd-border bg-rd-bg px-3 py-2 text-sm text-rd-ink focus:border-rd-primary focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="coupon-type" className="block text-xs font-semibold text-rd-muted">
              Discount Type *
            </label>
            <select
              id="coupon-type"
              value={draft.discount_type}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, discount_type: e.target.value as 'percent' | 'fixed' }))
              }
              className="mt-1 w-full rounded-sm border border-rd-border bg-rd-bg px-3 py-2 text-sm text-rd-ink focus:border-rd-primary focus:outline-none"
            >
              <option value="percent">Percentage (%)</option>
              <option value="fixed">Flat Amount (₹ INR)</option>
            </select>
          </div>

          <div>
            <label htmlFor="coupon-value" className="block text-xs font-semibold text-rd-muted">
              {draft.discount_type === 'percent' ? 'Discount (%)' : 'Discount Amount (₹)'} *
            </label>
            <input
              id="coupon-value"
              type="number"
              required
              min="0.01"
              max={draft.discount_type === 'percent' ? '100' : undefined}
              step="0.01"
              value={draft.discount_value}
              onChange={(e) => setDraft((prev) => ({ ...prev, discount_value: e.target.value }))}
              className="mt-1 w-full rounded-sm border border-rd-border bg-rd-bg px-3 py-2 font-mono text-sm tabular-nums text-rd-ink focus:border-rd-primary focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="coupon-min" className="block text-xs font-semibold text-rd-muted">
              Min Subtotal (₹)
            </label>
            <input
              id="coupon-min"
              type="number"
              min="0"
              step="0.01"
              value={draft.min_subtotal}
              onChange={(e) => setDraft((prev) => ({ ...prev, min_subtotal: e.target.value }))}
              className="mt-1 w-full rounded-sm border border-rd-border bg-rd-bg px-3 py-2 font-mono text-sm tabular-nums text-rd-ink focus:border-rd-primary focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="coupon-max" className="block text-xs font-semibold text-rd-muted">
              Max Discount Cap (₹)
            </label>
            <input
              id="coupon-max"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="Optional"
              value={draft.max_discount}
              onChange={(e) => setDraft((prev) => ({ ...prev, max_discount: e.target.value }))}
              className="mt-1 w-full rounded-sm border border-rd-border bg-rd-bg px-3 py-2 font-mono text-sm tabular-nums text-rd-ink focus:border-rd-primary focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="coupon-limit" className="block text-xs font-semibold text-rd-muted">
              Usage Limit
            </label>
            <input
              id="coupon-limit"
              type="number"
              min="1"
              placeholder="Unlimited"
              value={draft.usage_limit}
              onChange={(e) => setDraft((prev) => ({ ...prev, usage_limit: e.target.value }))}
              className="mt-1 w-full rounded-sm border border-rd-border bg-rd-bg px-3 py-2 font-mono text-sm tabular-nums text-rd-ink focus:border-rd-primary focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="coupon-start" className="block text-xs font-semibold text-rd-muted">
              Valid From
            </label>
            <input
              id="coupon-start"
              type="date"
              value={draft.starts_at}
              onChange={(e) => setDraft((prev) => ({ ...prev, starts_at: e.target.value }))}
              className="mt-1 w-full rounded-sm border border-rd-border bg-rd-bg px-3 py-2 text-sm text-rd-ink focus:border-rd-primary focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="coupon-end" className="block text-xs font-semibold text-rd-muted">
              Valid Until
            </label>
            <input
              id="coupon-end"
              type="date"
              value={draft.expires_at}
              onChange={(e) => setDraft((prev) => ({ ...prev, expires_at: e.target.value }))}
              className="mt-1 w-full rounded-sm border border-rd-border bg-rd-bg px-3 py-2 text-sm text-rd-ink focus:border-rd-primary focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="coupon-desc" className="block text-xs font-semibold text-rd-muted">
              Description (Shown to Customers)
            </label>
            <input
              id="coupon-desc"
              maxLength={500}
              placeholder="Valid on bookings above ₹10,000"
              value={draft.description}
              onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
              className="mt-1 w-full rounded-sm border border-rd-border bg-rd-bg px-3 py-2 text-sm text-rd-ink focus:border-rd-primary focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rd-surface-mid pt-4">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-rd-ink">
            <input
              type="checkbox"
              checked={draft.is_active}
              onChange={(e) => setDraft((prev) => ({ ...prev, is_active: e.target.checked }))}
              className="h-4 w-4 rounded-sm border-rd-border text-rd-primary"
            />
            Active &amp; redeemable
          </label>
          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm bg-rd-primary px-5 py-2 text-sm font-semibold text-white transition hover:bg-rd-primary-hover disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {saveMutation.isPending ? 'Saving...' : editing ? 'Update Coupon' : 'Create Coupon'}
          </button>
        </div>
      </form>

      {/* Coupon List */}
      {couponsQuery.isLoading ? (
        <TableSkeleton />
      ) : couponsQuery.isError ? (
        <ErrorState message="Failed to load coupons." onRetry={() => couponsQuery.refetch()} />
      ) : (couponsQuery.data ?? []).length === 0 ? (
        <EmptyState title="No coupons created yet" description="Add your first promotional code above." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-rd-border bg-rd-card">
          <table className="min-w-full divide-y divide-rd-border/70 text-sm">
            <thead className="bg-rd-surface-low text-left text-xs font-semibold uppercase tracking-wide text-rd-muted">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Offer</th>
                <th className="px-4 py-3">Discount</th>
                <th className="px-4 py-3">Usage</th>
                <th className="px-4 py-3">Validity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rd-surface-mid">
              {pagedItems.map((coupon) => (
                <tr key={coupon.id} className="hover:bg-rd-surface-low/60">
                  <td className="px-4 py-3">
                    <div className="inline-flex items-center gap-1.5 rounded-sm border border-rd-border bg-rd-surface-low px-2 py-1 font-mono text-xs font-semibold text-rd-primary">
                      {coupon.code}
                      <button
                        type="button"
                        onClick={() => copyCode(coupon.code)}
                        aria-label={`Copy ${coupon.code}`}
                        className="cursor-pointer text-rd-muted hover:text-rd-primary"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-rd-ink">{coupon.name}</div>
                    {Number(coupon.min_subtotal) > 0 && (
                      <div className="text-xs text-rd-muted">
                        Min {formatCurrency(coupon.min_subtotal)}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold tabular-nums text-rd-ink">
                    {coupon.discount_type === 'percent'
                      ? `${Number(coupon.discount_value)}% off`
                      : `${formatCurrency(coupon.discount_value)} off`}
                    {coupon.max_discount && (
                      <span className="block font-sans text-[11px] font-normal text-rd-muted">
                        Cap {formatCurrency(coupon.max_discount)}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-rd-muted">
                    {coupon.used_count} / {coupon.usage_limit ?? '∞'}
                  </td>
                  <td className="px-4 py-3 text-xs text-rd-muted">
                    {coupon.starts_at || coupon.expires_at
                      ? `${coupon.starts_at ?? 'Now'} – ${coupon.expires_at ?? 'No expiry'}`
                      : 'Always valid'}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleMutation.mutate(coupon)}
                      className={`cursor-pointer rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        coupon.is_active
                          ? 'bg-rd-tertiary-soft text-rd-tertiary'
                          : 'bg-rd-surface-mid text-rd-muted'
                      }`}
                    >
                      {coupon.is_active ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(coupon)}
                        aria-label={`Edit ${coupon.code}`}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-sm border border-rd-border px-2.5 py-1 text-xs font-medium text-rd-ink hover:border-rd-primary hover:text-rd-primary"
                      >
                        <Edit className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(coupon)}
                        aria-label={`Delete ${coupon.code}`}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-sm border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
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
        meta={meta}
        onPageChange={setPage}
        onPerPageChange={(next) => {
          setPerPage(next)
          setPage(1)
        }}
        alwaysShow
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Coupon"
        description={`Delete coupon "${deleteTarget?.code}"? Existing bookings will retain their saved discount snapshot.`}
        confirmLabel="Delete Coupon"
        tone="danger"
        isSubmitting={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </div>
  )
}

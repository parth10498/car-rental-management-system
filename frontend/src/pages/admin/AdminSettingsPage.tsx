import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAdminSettings, updateAdminSettings } from '../../api/endpoints'
import { extractApiError } from '../../api/client'
import { queryKeys } from '../../api/queryKeys'
import { PageMeta } from '../../components/PageMeta'
import { ErrorState, TableSkeleton } from '../../components/StateFeedback'
import { useToast } from '../../components/ToastContext'
import type { SiteSettings } from '../../types/api'

export function AdminSettingsPage() {
  const queryClient = useQueryClient()
  const { notify } = useToast()
  const [form, setForm] = useState<Partial<SiteSettings>>({})

  const query = useQuery({
    queryKey: queryKeys.adminSettings,
    queryFn: fetchAdminSettings,
  })

  useEffect(() => {
    if (query.data) setForm(query.data)
  }, [query.data])

  const mutation = useMutation({
    mutationFn: () => updateAdminSettings(form),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.adminSettings, updated)
      queryClient.invalidateQueries({ queryKey: queryKeys.siteSettings })
      notify('Site settings saved.', 'success')
    },
    onError: (err) => notify(extractApiError(err).message, 'error'),
  })

  if (query.isLoading) return <TableSkeleton rows={6} />
  if (query.isError) return <ErrorState message="Failed to load settings." onRetry={() => query.refetch()} />

  const setField = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageMeta title="Site Settings — Admin" />
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-rd-secondary">Configuration</p>
        <h1 className="mt-0.5 font-serif text-3xl font-semibold text-rd-ink">Business &amp; Booking Settings</h1>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          mutation.mutate()
        }}
        className="space-y-6 rounded-xl border border-rd-border bg-rd-card p-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="set-bname" className="block text-xs font-semibold text-stone-700">Business Name</label>
            <input id="set-bname" value={form.business_name ?? ''} onChange={(e) => setField('business_name', e.target.value)} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="set-tag" className="block text-xs font-semibold text-stone-700">Tagline</label>
            <input id="set-tag" value={form.business_tagline ?? ''} onChange={(e) => setField('business_tagline', e.target.value)} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="set-phone" className="block text-xs font-semibold text-stone-700">Contact Phone</label>
            <input id="set-phone" value={form.contact_phone ?? ''} onChange={(e) => setField('contact_phone', e.target.value)} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="set-wa" className="block text-xs font-semibold text-stone-700">WhatsApp Number</label>
            <input id="set-wa" value={form.whatsapp_number ?? ''} onChange={(e) => setField('whatsapp_number', e.target.value)} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="set-email" className="block text-xs font-semibold text-stone-700">Contact / Alert Email</label>
            <input id="set-email" type="email" value={form.contact_email ?? ''} onChange={(e) => setField('contact_email', e.target.value)} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="set-maxdays" className="block text-xs font-semibold text-stone-700">Max Rental Days</label>
            <input id="set-maxdays" type="number" min={1} max={90} value={form.max_rental_days ?? 30} onChange={(e) => setField('max_rental_days', Number(e.target.value))} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="set-tz" className="block text-xs font-semibold text-stone-700">Timezone</label>
            <input id="set-tz" value={form.timezone ?? 'Asia/Kolkata'} onChange={(e) => setField('timezone', e.target.value)} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="set-cur" className="block text-xs font-semibold text-stone-700">Currency (ISO 4217)</label>
            <input id="set-cur" maxLength={3} value={form.currency ?? 'INR'} onChange={(e) => setField('currency', e.target.value.toUpperCase())} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          </div>

          {/* Dynamic Tax & GST Configuration */}
          <div className="sm:col-span-2 rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-stone-900">Tax &amp; GST Rate Configuration</h2>
                <p className="text-xs text-stone-600">
                  Set dynamic GST percentage applied automatically on vehicle quotes and customer bookings.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[0, 5, 12, 18, 28].map((slab) => (
                  <button
                    key={slab}
                    type="button"
                    onClick={() => setField('gst_percent', slab)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                      Number(form.gst_percent ?? 0) === slab
                        ? 'border-amber-700 bg-amber-700 text-white'
                        : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    {slab}%
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-center">
              <div>
                <label htmlFor="set-gst" className="block text-xs font-semibold text-stone-700">
                  GST Percentage (%)
                </label>
                <input
                  id="set-gst"
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  value={form.gst_percent ?? 0}
                  onChange={(e) => setField('gst_percent', Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-xs text-stone-600">
                Preview on ₹10,000 booking:{' '}
                <strong className="text-stone-900">
                  ₹10,000 + {Number(form.gst_percent ?? 0)}% GST (₹
                  {((10000 * Number(form.gst_percent ?? 0)) / 100).toLocaleString('en-IN')}) = ₹
                  {(10000 + (10000 * Number(form.gst_percent ?? 0)) / 100).toLocaleString('en-IN')}
                </strong>
              </div>
            </div>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="set-addr" className="block text-xs font-semibold text-stone-700">Business Address</label>
            <input id="set-addr" value={form.business_address ?? ''} onChange={(e) => setField('business_address', e.target.value)} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="set-hero-t" className="block text-xs font-semibold text-stone-700">Hero Title</label>
            <input id="set-hero-t" value={form.hero_title ?? ''} onChange={(e) => setField('hero_title', e.target.value)} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="set-hero-s" className="block text-xs font-semibold text-stone-700">Hero Subtitle</label>
            <textarea id="set-hero-s" rows={2} value={form.hero_subtitle ?? ''} onChange={(e) => setField('hero_subtitle', e.target.value)} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="set-about" className="block text-xs font-semibold text-stone-700">About Content</label>
            <textarea id="set-about" rows={3} value={form.about_content ?? ''} onChange={(e) => setField('about_content', e.target.value)} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="set-privacy" className="block text-xs font-semibold text-stone-700">Privacy Policy</label>
            <textarea id="set-privacy" rows={3} value={form.privacy_content ?? ''} onChange={(e) => setField('privacy_content', e.target.value)} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="set-terms" className="block text-xs font-semibold text-stone-700">Terms &amp; Conditions</label>
            <textarea id="set-terms" rows={3} value={form.terms_content ?? ''} onChange={(e) => setField('terms_content', e.target.value)} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
          </div>
        </div>

        <button
          type="submit"
          disabled={mutation.isPending}
          className="cursor-pointer rounded-sm bg-rd-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-rd-primary-hover disabled:opacity-50"
        >
          {mutation.isPending ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  )
}

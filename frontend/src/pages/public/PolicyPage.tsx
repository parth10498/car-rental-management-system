import { PageMeta } from '../../components/PageMeta'
import { useSiteSettings } from '../../hooks/useSiteSettings'

export function PolicyPage({ kind }: { kind: 'privacy' | 'terms' }) {
  const { data: settings } = useSiteSettings()
  const brandName = settings?.business_name || 'RoyalDrive Rentals'
  const title = kind === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'
  const content =
    kind === 'privacy'
      ? settings?.privacy_content ||
        'We collect only the contact and booking itinerary details required to evaluate and fulfill your car rental request.'
      : settings?.terms_content ||
        'Booking requests remain pending until confirmed by our dispatch desk. Rental days are calculated inclusively per calendar date.'

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <PageMeta title={`${title} — ${brandName}`} />
      <h1 className="font-serif text-3xl font-bold text-stone-900">{title}</h1>
      <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-6 text-sm leading-relaxed text-stone-700 whitespace-pre-line">
        {content}
      </div>
    </div>
  )
}

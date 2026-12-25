import { Link } from 'react-router-dom'
import { Award, CalendarCheck, Shield } from 'lucide-react'
import { PageMeta } from '../../components/PageMeta'
import { useSiteSettings } from '../../hooks/useSiteSettings'

export function AboutPage() {
  const { data: settings } = useSiteSettings()
  const brandName = settings?.business_name || 'RoyalDrive Rentals'

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <PageMeta title={`About — ${brandName}`} description={`Learn about ${brandName} and our occasion car rental service.`} />

      <h1 className="font-serif text-3xl font-bold text-stone-900 sm:text-4xl">About {brandName}</h1>
      <p className="mt-4 max-w-3xl text-base leading-relaxed text-stone-700">
        {settings?.about_content ||
          'We provide impeccably maintained luxury, vintage, and executive vehicles tailored for weddings, engagements, birthdays, and corporate hospitality.'}
      </p>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-stone-200 bg-white p-6">
          <Award className="h-6 w-6 text-amber-700" />
          <h2 className="mt-3 text-base font-semibold text-stone-900">Concierge Standards</h2>
          <p className="mt-2 text-sm text-stone-600">
            Every vehicle is inspected and detailed prior to dispatch so it arrives camera-ready for your milestone.
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-6">
          <CalendarCheck className="h-6 w-6 text-amber-700" />
          <h2 className="mt-3 text-base font-semibold text-stone-900">Transparent Calendar</h2>
          <p className="mt-2 text-sm text-stone-600">
            Clear inclusive-day pricing with occasion-specific rates shown upfront before you send a request.
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-6">
          <Shield className="h-6 w-6 text-amber-700" />
          <h2 className="mt-3 text-base font-semibold text-stone-900">Verified Dispatch</h2>
          <p className="mt-2 text-sm text-stone-600">
            Every booking request is personally reviewed by our dispatch desk to guarantee zero double-bookings.
          </p>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link to="/cars" className="rounded-lg bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700">
          Explore the Fleet
        </Link>
        <Link to="/contact" className="rounded-lg border border-stone-300 px-5 py-2.5 text-sm font-semibold text-stone-800 hover:bg-stone-100">
          Contact Us
        </Link>
      </div>
    </div>
  )
}

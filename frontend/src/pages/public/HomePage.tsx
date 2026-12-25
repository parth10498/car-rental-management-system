import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Calendar, CheckCircle2, MessageCircle, Search, ShieldCheck, Sparkles } from 'lucide-react'
import { fetchPublicCars, fetchPublicCategories, fetchPublicOccasions } from '../../api/endpoints'
import { queryKeys } from '../../api/queryKeys'
import { CarCard } from '../../components/CarCard'
import { CategoryFilterBar } from '../../components/CategoryFilterBar'
import { PageMeta } from '../../components/PageMeta'
import { CardsSkeleton, EmptyState, ErrorState } from '../../components/StateFeedback'
import { useSiteSettings } from '../../hooks/useSiteSettings'
import { addDaysToYmd, buildWhatsAppUrl, todayBusinessDate } from '../../utils/format'

export function HomePage() {
  const navigate = useNavigate()
  const { data: settings } = useSiteSettings()
  const tz = settings?.timezone || 'Asia/Kolkata'
  const today = todayBusinessDate(tz)

  const [startDate, setStartDate] = useState(addDaysToYmd(today, 2))
  const [endDate, setEndDate] = useState(addDaysToYmd(today, 3))
  const [occasionSlug, setOccasionSlug] = useState('')
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])

  const fleetParams =
    selectedCategories.length > 0
      ? { category: selectedCategories.join(','), per_page: 6 }
      : { featured: 1, per_page: 6 }

  const featuredQuery = useQuery({
    queryKey: queryKeys.publicCars(fleetParams),
    queryFn: () => fetchPublicCars(fleetParams),
  })

  const categoriesQuery = useQuery({
    queryKey: queryKeys.categories,
    queryFn: fetchPublicCategories,
  })

  const occasionsQuery = useQuery({
    queryKey: queryKeys.occasions,
    queryFn: fetchPublicOccasions,
  })

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (startDate) params.set('start_date', startDate)
    if (endDate) params.set('end_date', endDate)
    if (occasionSlug) params.set('occasion', occasionSlug)
    navigate(`/cars?${params.toString()}`)
  }

  const brandName = settings?.business_name || 'RoyalDrive Rentals'
  const whatsappUrl = buildWhatsAppUrl(
    settings?.whatsapp_number || settings?.contact_phone || '+919712165616',
    `Hello ${brandName}, I would like assistance booking a car for an upcoming event.`,
  )

  return (
    <div>
      <PageMeta
        title={`${brandName} — Occasion & Luxury Car Rentals`}
        description={settings?.hero_subtitle || 'Book curated cars for weddings, engagements, birthdays, and corporate events.'}
      />

      {/* Hero Section */}
      <section className="relative bg-rd-bg">
        <div className="relative overflow-hidden bg-rd-dark pb-20 pt-16 text-white sm:pb-24 sm:pt-24">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_82%_18%,_rgba(166,124,82,0.28),_transparent_50%),radial-gradient(circle_at_12%_90%,_rgba(110,37,23,0.42),_transparent_55%)]" />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rd-dark-accent/40 bg-rd-dark-accent/10 px-3.5 py-1 text-xs font-medium tracking-wide text-rd-dark-accent">
                <Sparkles className="h-3.5 w-3.5" />
                Weddings · Engagements · Birthdays · Corporate Events
              </span>
              <h1 className="mt-6 font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-[#FBF9F5] sm:text-5xl lg:text-[56px]">
                {settings?.hero_title || 'Arrive Unforgettable for Every Celebration'}
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#E4E2DE]/90 sm:text-lg">
                {settings?.hero_subtitle ||
                  'Handpicked luxury sedans, vintage classics, and executive SUVs with transparent INR packages and dedicated concierge confirmation.'}
              </p>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <form
            onSubmit={handleSearch}
            className="rd-hero-shadow relative z-20 -mt-12 grid grid-cols-1 gap-4 rounded-xl border border-rd-border bg-rd-card p-5 text-rd-ink sm:grid-cols-2 lg:grid-cols-4 lg:items-end lg:p-6"
          >
            <div>
              <label htmlFor="hero-start-date" className="block text-xs font-semibold uppercase tracking-wider text-rd-muted">
                Pickup Date
              </label>
              <input
                id="hero-start-date"
                type="date"
                min={today}
                value={startDate}
                onChange={(e) => {
                  const val = e.target.value
                  setStartDate(val)
                  if (endDate < val) setEndDate(val)
                }}
                className="mt-1.5 w-full rounded-sm border border-rd-border bg-rd-bg px-3 py-2.5 text-sm text-rd-ink focus:border-rd-primary focus:outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="hero-end-date" className="block text-xs font-semibold uppercase tracking-wider text-rd-muted">
                Return Date
              </label>
              <input
                id="hero-end-date"
                type="date"
                min={startDate || today}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1.5 w-full rounded-sm border border-rd-border bg-rd-bg px-3 py-2.5 text-sm text-rd-ink focus:border-rd-primary focus:outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="hero-occasion" className="block text-xs font-semibold uppercase tracking-wider text-rd-muted">
                Occasion
              </label>
              <select
                id="hero-occasion"
                value={occasionSlug}
                onChange={(e) => setOccasionSlug(e.target.value)}
                className="mt-1.5 w-full rounded-sm border border-rd-border bg-rd-bg px-3 py-2.5 text-sm text-rd-ink focus:border-rd-primary focus:outline-none"
              >
                <option value="">All Occasions</option>
                {(occasionsQuery.data ?? []).map((occ) => (
                  <option key={occ.id} value={occ.slug}>
                    {occ.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-sm bg-rd-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rd-primary-hover"
            >
              <Search className="h-4 w-4" />
              Check Availability
            </button>
          </form>
        </div>
      </section>

      {/* Featured Fleet & Category Quick Filter */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-rd-secondary">Curated Collection</p>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-rd-ink sm:text-4xl">Featured Fleet</h2>
            <p className="mt-1.5 text-sm text-rd-muted">Our most requested vehicles — filter by category below.</p>
          </div>
          <Link
            to={
              selectedCategories.length > 0
                ? `/cars?category=${encodeURIComponent(selectedCategories.join(','))}`
                : '/cars'
            }
            className="text-sm font-semibold text-rd-primary transition hover:text-rd-primary-hover"
          >
            View all vehicles &rarr;
          </Link>
        </div>

        <div className="mb-8">
          <CategoryFilterBar
            categories={categoriesQuery.data ?? []}
            selectedSlugs={selectedCategories}
            onChange={setSelectedCategories}
            allLabel="All Featured"
          />
        </div>

        {featuredQuery.isLoading ? (
          <CardsSkeleton count={3} />
        ) : featuredQuery.isError ? (
          <ErrorState message="Could not load featured vehicles." onRetry={() => featuredQuery.refetch()} />
        ) : (featuredQuery.data?.data ?? []).length === 0 ? (
          <EmptyState
            title="No vehicles in this category yet"
            description="Try another vehicle category or view the full fleet."
            action={
              <button
                type="button"
                onClick={() => setSelectedCategories([])}
                className="rounded-sm bg-rd-primary px-4 py-2 text-sm font-semibold text-white hover:bg-rd-primary-hover"
              >
                Show Featured Fleet
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {(featuredQuery.data?.data ?? []).map((car) => (
              <CarCard key={car.id} car={car} />
            ))}
          </div>
        )}
      </section>

      {/* Occasions Grid */}
      <section className="border-y border-rd-border bg-rd-surface-low py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-rd-secondary">Celebrations &amp; Transfers</p>
          <h2 className="mt-1 font-serif text-3xl font-semibold text-rd-ink">Tailored for Every Occasion</h2>
          <p className="mt-1.5 text-sm text-rd-muted">Select an event type to browse matching vehicles and rates.</p>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {(occasionsQuery.data ?? []).map((occ) => (
              <Link
                key={occ.id}
                to={`/cars?occasion=${encodeURIComponent(occ.slug)}`}
                className="flex flex-col justify-between rounded-xl border border-rd-border bg-rd-card p-5 transition duration-150 hover:border-rd-primary"
              >
                <div>
                  <h3 className="font-serif text-lg font-semibold text-rd-ink">{occ.name}</h3>
                  {occ.description && <p className="mt-2 text-xs leading-relaxed text-rd-muted">{occ.description}</p>}
                </div>
                <span className="mt-4 text-xs font-semibold text-rd-primary">
                  Explore cars &rarr;
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How Booking Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-rd-secondary">Concierge Protocol</p>
        <h2 className="mt-1 font-serif text-3xl font-semibold text-rd-ink">How Booking Works</h2>
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-rd-border bg-rd-card p-6">
            <Calendar className="h-7 w-7 text-rd-secondary" />
            <h3 className="mt-4 font-serif text-lg font-semibold text-rd-ink">1. Choose Vehicle &amp; Dates</h3>
            <p className="mt-2 text-sm leading-relaxed text-rd-muted">
              Browse available cars by time slot or inclusive calendar days with transparent INR and GST rates upfront.
            </p>
          </div>
          <div className="rounded-xl border border-rd-border bg-rd-card p-6">
            <ShieldCheck className="h-7 w-7 text-rd-secondary" />
            <h3 className="mt-4 font-serif text-lg font-semibold text-rd-ink">2. Submit Booking Request</h3>
            <p className="mt-2 text-sm leading-relaxed text-rd-muted">
              Enter your pickup details and receive a unique booking reference. No online payment is required at request time.
            </p>
          </div>
          <div className="rounded-xl border border-rd-border bg-rd-card p-6">
            <CheckCircle2 className="h-7 w-7 text-rd-tertiary" />
            <h3 className="mt-4 font-serif text-lg font-semibold text-rd-ink">3. Dispatch Confirmation</h3>
            <p className="mt-2 text-sm leading-relaxed text-rd-muted">
              Our concierge desk verifies schedule readiness and confirms your reservation by email and WhatsApp.
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-6 rounded-xl bg-rd-dark p-8 text-[#FBF9F5] md:flex-row md:items-center">
          <div>
            <h3 className="font-serif text-2xl font-semibold sm:text-3xl">Planning a multi-car convoy or custom itinerary?</h3>
            <p className="mt-2 text-sm text-[#CFCAC4]">
              Speak directly with our Surat &amp; Valod dispatch desk for curated packages and event coordination.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-rd-tertiary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rd-tertiary-hover"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp Concierge
            </a>
            <Link
              to="/contact"
              className="rounded-sm border border-[#55423F] px-5 py-2.5 text-sm font-semibold text-[#FBF9F5] transition hover:bg-[#2A2A28]"
            >
              Send Enquiry
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

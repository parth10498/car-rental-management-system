import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { RotateCcw, Search } from 'lucide-react'
import { fetchPublicCars, fetchPublicCategories, fetchPublicOccasions } from '../../api/endpoints'
import { queryKeys } from '../../api/queryKeys'
import { CarCard } from '../../components/CarCard'
import { CategoryFilterBar } from '../../components/CategoryFilterBar'
import { PageMeta } from '../../components/PageMeta'
import { PaginationControls } from '../../components/PaginationControls'
import { CardsSkeleton, EmptyState, ErrorState } from '../../components/StateFeedback'
import { useSiteSettings } from '../../hooks/useSiteSettings'
import { todayBusinessDate } from '../../utils/format'

export function CarsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { data: settings } = useSiteSettings()
  const today = todayBusinessDate(settings?.timezone || 'Asia/Kolkata')

  const qParam = searchParams.get('q') ?? ''
  const [searchInput, setSearchInput] = useState(qParam)

  useEffect(() => {
    setSearchInput(qParam)
  }, [qParam])

  // Debounce search input synchronization to URL
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchInput !== qParam) {
        const next = new URLSearchParams(searchParams)
        if (searchInput.trim()) next.set('q', searchInput.trim())
        else next.delete('q')
        next.delete('page')
        setSearchParams(next, { replace: true })
      }
    }, 350)
    return () => window.clearTimeout(timer)
  }, [searchInput, qParam, searchParams, setSearchParams])

  const category = searchParams.get('category') ?? ''
  const selectedCategories = category
    ? category
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : []
  const occasion = searchParams.get('occasion') ?? ''
  const seats = searchParams.get('seats') ?? ''
  const minPrice = searchParams.get('min_price') ?? ''
  const startDate = searchParams.get('start_date') ?? ''
  const endDate = searchParams.get('end_date') ?? ''
  const sort = searchParams.get('sort') ?? 'featured'
  const page = Number(searchParams.get('page') ?? '1') || 1

  const filters: Record<string, unknown> = {
    page,
    per_page: 9,
    sort,
  }
  if (qParam) filters.q = qParam
  if (category) filters.category = category
  if (occasion) filters.occasion = occasion
  if (seats) filters.seats = seats
  if (minPrice) filters.min_price = minPrice
  if (startDate && endDate) {
    filters.start_date = startDate
    filters.end_date = endDate
  }

  const carsQuery = useQuery({
    queryKey: queryKeys.publicCars(filters),
    queryFn: () => fetchPublicCars(filters),
  })

  const categoriesQuery = useQuery({
    queryKey: queryKeys.categories,
    queryFn: fetchPublicCategories,
  })

  const occasionsQuery = useQuery({
    queryKey: queryKeys.occasions,
    queryFn: fetchPublicOccasions,
  })

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setSearchParams(next, { replace: true })
  }

  const resetAll = () => {
    setSearchInput('')
    setSearchParams(new URLSearchParams(), { replace: true })
  }

  const carryParams = new URLSearchParams()
  if (startDate && endDate) {
    carryParams.set('start_date', startDate)
    carryParams.set('end_date', endDate)
  }
  if (occasion) carryParams.set('occasion', occasion)
  const querySuffix = carryParams.toString() ? `?${carryParams.toString()}` : ''

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PageMeta
        title={`Fleet Catalog — ${settings?.business_name || 'RoyalDrive Rentals'}`}
        description="Search and filter luxury, vintage, and executive occasion vehicles by date availability, seats, category, and daily rate."
      />

      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-rd-secondary">Catalog &amp; Packages</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-rd-ink sm:text-4xl">Our Curated Fleet</h1>
        <p className="mt-1.5 text-sm text-rd-muted">
          Filter by event dates, seating capacity, category, and duration slots.
        </p>
      </div>

      {/* Responsive Category Filter (Mobile Multi-Select Dropdown / Desktop Pills) */}
      <div className="mb-6">
        <CategoryFilterBar
          categories={categoriesQuery.data ?? []}
          selectedSlugs={selectedCategories}
          onChange={(slugs) => updateParam('category', slugs.join(','))}
        />
      </div>

      {/* Filters Panel */}
      <section aria-label="Fleet filters" className="mb-8 rounded-xl border border-rd-border bg-rd-card p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label htmlFor="filter-q" className="block text-xs font-semibold text-rd-muted">
              Search Model or Make
            </label>
            <div className="relative mt-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-rd-outline" />
              <input
                id="filter-q"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="e.g. Rolls-Royce, S-Class"
                className="w-full rounded-sm border border-rd-border bg-rd-bg py-2 pl-9 pr-3 text-sm text-rd-ink focus:border-rd-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter-occasion" className="block text-xs font-semibold text-rd-muted">
              Occasion
            </label>
            <select
              id="filter-occasion"
              value={occasion}
              onChange={(e) => updateParam('occasion', e.target.value)}
              className="mt-1 w-full rounded-sm border border-rd-border bg-rd-bg px-3 py-2 text-sm text-rd-ink focus:border-rd-primary focus:outline-none"
            >
              <option value="">All Occasions</option>
              {(occasionsQuery.data ?? []).map((occ) => (
                <option key={occ.id} value={occ.slug}>
                  {occ.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-sort" className="block text-xs font-semibold text-rd-muted">
              Sort By
            </label>
            <select
              id="filter-sort"
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="mt-1 w-full rounded-sm border border-rd-border bg-rd-bg px-3 py-2 text-sm text-rd-ink focus:border-rd-primary focus:outline-none"
            >
              <option value="featured">Featured First</option>
              <option value="price_asc">Daily Rate: Low to High</option>
              <option value="price_desc">Daily Rate: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
              <option value="name_desc">Name: Z to A</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-start-date" className="block text-xs font-semibold text-rd-muted">
              Available From
            </label>
            <input
              id="filter-start-date"
              type="date"
              min={today}
              value={startDate}
              onChange={(e) => {
                const next = new URLSearchParams(searchParams)
                const val = e.target.value
                if (val) {
                  next.set('start_date', val)
                  if (!endDate || endDate < val) next.set('end_date', val)
                } else {
                  next.delete('start_date')
                  next.delete('end_date')
                }
                next.delete('page')
                setSearchParams(next, { replace: true })
              }}
              className="mt-1 w-full rounded-sm border border-rd-border bg-rd-bg px-3 py-2 text-sm text-rd-ink focus:border-rd-primary focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="filter-end-date" className="block text-xs font-semibold text-rd-muted">
              Available To
            </label>
            <input
              id="filter-end-date"
              type="date"
              min={startDate || today}
              value={endDate}
              onChange={(e) => updateParam('end_date', e.target.value)}
              disabled={!startDate}
              className="mt-1 w-full rounded-sm border border-rd-border bg-rd-bg px-3 py-2 text-sm text-rd-ink disabled:bg-rd-surface-mid focus:border-rd-primary focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="filter-seats" className="block text-xs font-semibold text-rd-muted">
              Minimum Seats
            </label>
            <select
              id="filter-seats"
              value={seats}
              onChange={(e) => updateParam('seats', e.target.value)}
              className="mt-1 w-full rounded-sm border border-rd-border bg-rd-bg px-3 py-2 text-sm text-rd-ink focus:border-rd-primary focus:outline-none"
            >
              <option value="">Any</option>
              <option value="2">2+ seats</option>
              <option value="4">4+ seats</option>
              <option value="5">5+ seats</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={resetAll}
              title="Reset all filters"
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-sm border border-rd-border px-3 py-2 text-sm font-medium text-rd-ink transition hover:border-rd-primary hover:text-rd-primary"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Filters
            </button>
          </div>
        </div>
      </section>

      {/* Results */}
      {carsQuery.isLoading ? (
        <CardsSkeleton count={6} />
      ) : carsQuery.isError ? (
        <ErrorState message="Failed to load fleet catalog." onRetry={() => carsQuery.refetch()} />
      ) : (carsQuery.data?.data.length ?? 0) === 0 ? (
        <EmptyState
          title="No matching vehicles found"
          description="Try widening your date window, clearing price limits, or switching categories."
          action={
            <button
              type="button"
              onClick={resetAll}
              className="rounded-sm bg-rd-primary px-4 py-2 text-sm font-semibold text-white hover:bg-rd-primary-hover"
            >
              Clear Filters
            </button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {carsQuery.data!.data.map((car) => (
              <CarCard key={car.id} car={car} querySuffix={querySuffix} />
            ))}
          </div>
          <PaginationControls
            meta={carsQuery.data?.meta}
            onPageChange={(nextPage) => updateParam('page', String(nextPage))}
          />
        </>
      )}
    </div>
  )
}

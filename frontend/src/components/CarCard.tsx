import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Clock, Users, Fuel, Settings2, UserCheck } from 'lucide-react'
import type { Car } from '../types/api'
import { formatCurrency } from '../utils/format'
import { FleetImage } from './FleetImage'

export function CarCard({ car, querySuffix = '' }: { car: Car; querySuffix?: string }) {
  const primaryImage = car.images?.find((img) => img.is_primary) ?? car.images?.[0]
  const [selectedSlotId, setSelectedSlotId] = useState<number | null>(null)

  const slots = car.time_slots ?? []
  const activeSlot = slots.find((s) => s.time_slot_id === selectedSlotId) ?? null
  const displayedPrice = activeSlot ? activeSlot.effective_rate : car.daily_rate
  const displayedUnit = activeSlot ? (activeSlot.name || `${activeSlot.hours}h package`) : 'per day'

  const effectiveSuffix = (() => {
    if (!activeSlot) return querySuffix
    const params = new URLSearchParams(querySuffix.startsWith('?') ? querySuffix.slice(1) : querySuffix)
    params.set('time_slot_id', String(activeSlot.time_slot_id))
    return `?${params.toString()}`
  })()

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-rd-border bg-rd-card transition duration-150 hover:-translate-y-0.5 hover:border-rd-accent">
      <Link to={`/cars/${car.slug}${effectiveSuffix}`} className="relative block aspect-[16/10] overflow-hidden bg-rd-surface-low">
        {primaryImage ? (
          <FleetImage
            src={primaryImage.thumbnail_url || primaryImage.url}
            alt={primaryImage.alt_text || car.name}
            loading="lazy"
            className="h-full w-full"
            imgClassName="transition duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-rd-muted">No photo available</div>
        )}
        {car.is_featured && (
          <span className="absolute left-3 top-3 z-20 rounded-full bg-rd-secondary px-2.5 py-1 text-xs font-semibold text-white">
            Featured
          </span>
        )}
        {car.driver_required && (
          <span className="absolute right-3 top-3 z-20 inline-flex items-center gap-1 rounded-full bg-rd-tertiary px-2.5 py-1 text-[11px] font-semibold text-white">
            <UserCheck className="h-3 w-3 text-[#8DD6CE]" />
            With Driver (Mandatory)
          </span>
        )}
        {car.category && (
          <span className="absolute bottom-3 left-3 z-20 rounded-full bg-rd-dark/85 px-3 py-1 text-xs font-medium text-[#FBF9F5]">
            {car.category.name}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-serif text-xl font-semibold leading-snug text-rd-ink">
              <Link to={`/cars/${car.slug}${effectiveSuffix}`} className="transition hover:text-rd-primary">
                {car.name}
              </Link>
            </h3>
            <p className="mt-0.5 text-xs text-rd-muted">
              {car.make} {car.model} {car.year ? `· ${car.year}` : ''}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <span className="font-mono text-base font-semibold tabular-nums text-rd-ink">
              {formatCurrency(displayedPrice)}
            </span>
            <span className="block text-xs text-rd-muted">{displayedUnit}</span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-3 text-xs text-rd-muted">
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-rd-secondary" />
            {car.seats} seats
          </span>
          <span className="inline-flex items-center gap-1.5 capitalize">
            <Settings2 className="h-3.5 w-3.5 text-rd-secondary" />
            {car.transmission}
          </span>
          <span className="inline-flex items-center gap-1.5 capitalize">
            <Fuel className="h-3.5 w-3.5 text-rd-secondary" />
            {car.fuel_type}
          </span>
        </div>

        {car.driver_required && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-sm border border-[#BBDCD8] bg-rd-tertiary-soft px-3 py-1.5 text-xs text-rd-tertiary">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <UserCheck className="h-3.5 w-3.5" />
              Driver mandatory
            </span>
            {car.driver?.name && (
              <span className="truncate font-medium text-rd-ink">{car.driver.name}</span>
            )}
          </div>
        )}

        {slots.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs" role="group" aria-label="Time slots">
            <span className="inline-flex items-center gap-1 font-medium text-rd-muted">
              <Clock className="h-3.5 w-3.5 text-rd-secondary" />
              Slots:
            </span>
            {slots.map((slot) => {
              const isSelected = activeSlot?.time_slot_id === slot.time_slot_id
              return (
                <button
                  key={slot.time_slot_id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() =>
                    setSelectedSlotId((prev) => (prev === slot.time_slot_id ? null : slot.time_slot_id))
                  }
                  className={`cursor-pointer rounded-full border px-2.5 py-0.5 font-mono text-xs font-medium tabular-nums transition duration-150 ${
                    isSelected
                      ? 'border-rd-primary bg-rd-primary text-white'
                      : 'border-rd-border bg-rd-surface-low text-rd-ink hover:border-rd-primary hover:text-rd-primary'
                  }`}
                >
                  {slot.hours}h
                </button>
              )
            })}
          </div>
        )}

        <div className="mt-auto flex gap-2.5 border-t border-rd-surface-mid pt-4 mt-5">
          <Link
            to={`/cars/${car.slug}${effectiveSuffix}`}
            className="flex-1 rounded-sm border border-rd-border px-3 py-2 text-center text-sm font-semibold text-rd-ink transition hover:border-rd-primary hover:text-rd-primary"
          >
            View Details
          </Link>
          <Link
            to={`/book/${car.slug}${effectiveSuffix}`}
            className="flex-1 rounded-sm bg-rd-primary px-3 py-2 text-center text-sm font-semibold text-white transition hover:bg-rd-primary-hover"
          >
            Book Now
          </Link>
        </div>
      </div>
    </article>
  )
}

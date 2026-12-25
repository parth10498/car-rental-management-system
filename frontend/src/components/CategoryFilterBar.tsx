import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, X } from 'lucide-react'
import type { Category } from '../types/api'

interface CategoryFilterBarProps {
  categories: Category[]
  selectedSlugs: string[]
  onChange: (slugs: string[]) => void
  allLabel?: string
}

export function CategoryFilterBar({
  categories,
  selectedSlugs,
  onChange,
  allLabel = 'All Categories',
}: CategoryFilterBarProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!dropdownOpen) return

    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDropdownOpen(false)
    }

    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [dropdownOpen])

  const visibleCategories = categories.filter(
    (c) => typeof c.cars_count !== 'number' || c.cars_count > 0,
  )

  if (visibleCategories.length === 0) return null

  const toggleSlug = (slug: string) => {
    if (selectedSlugs.includes(slug)) {
      onChange(selectedSlugs.filter((s) => s !== slug))
    } else {
      onChange([...selectedSlugs, slug])
    }
  }

  const selectedNames = visibleCategories
    .filter((c) => selectedSlugs.includes(c.slug))
    .map((c) => c.name)

  const mobileLabel =
    selectedNames.length === 0
      ? allLabel
      : selectedNames.length === 1
        ? selectedNames[0]
        : `${selectedNames.length} categories selected`

  const baseClass =
    'inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-medium transition duration-150 cursor-pointer'
  const activeClass = 'border-rd-primary bg-rd-primary text-white'
  const idleClass = 'border-rd-border bg-rd-card text-rd-ink hover:border-rd-primary hover:text-rd-primary'

  return (
    <div>
      {/* Mobile Multi-Select Dropdown (< 768px) */}
      <div ref={containerRef} className="relative md:hidden">
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={dropdownOpen}
          aria-label="Vehicle Categories"
          onClick={() => setDropdownOpen((v) => !v)}
          className="flex w-full items-center justify-between rounded-sm border border-rd-border bg-rd-card px-4 py-2.5 text-left text-sm font-medium text-rd-ink focus:border-rd-primary focus:outline-none"
        >
          <span className="truncate">{mobileLabel}</span>
          <ChevronDown
            className={`ml-2 h-4 w-4 shrink-0 text-rd-muted transition ${dropdownOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {dropdownOpen && (
          <div
            role="listbox"
            aria-multiselectable="true"
            aria-label="Select vehicle categories"
            className="rd-sticky-shadow absolute left-0 right-0 z-30 mt-2 rounded-xl border border-rd-border bg-rd-card p-2"
          >
            <div className="max-h-64 space-y-1 overflow-y-auto">
              {visibleCategories.map((cat) => {
                const checked = selectedSlugs.includes(cat.slug)
                return (
                  <label
                    key={cat.id}
                    className={`flex cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-sm transition ${
                      checked ? 'bg-rd-primary-soft/60 font-semibold text-rd-primary' : 'text-rd-ink hover:bg-rd-surface-low'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSlug(cat.slug)}
                        className="sr-only"
                      />
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-sm border ${
                          checked ? 'border-rd-primary bg-rd-primary text-white' : 'border-rd-border bg-rd-card'
                        }`}
                      >
                        {checked && <Check className="h-3 w-3" />}
                      </span>
                      <span>{cat.name}</span>
                    </span>
                    {typeof cat.cars_count === 'number' && (
                      <span className="rounded-full bg-rd-surface-mid px-2 py-0.5 font-mono text-xs tabular-nums text-rd-muted">
                        {cat.cars_count}
                      </span>
                    )}
                  </label>
                )
              })}
            </div>

            <div className="mt-2 flex items-center justify-between border-t border-rd-surface-mid px-2 pt-2">
              <button
                type="button"
                onClick={() => onChange([])}
                disabled={selectedSlugs.length === 0}
                className="text-xs font-medium text-rd-muted hover:text-rd-primary disabled:opacity-40"
              >
                Clear all
              </button>
              <button
                type="button"
                onClick={() => setDropdownOpen(false)}
                className="rounded-sm bg-rd-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-rd-primary-hover"
              >
                Done
              </button>
            </div>
          </div>
        )}

        {selectedNames.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {visibleCategories
              .filter((c) => selectedSlugs.includes(c.slug))
              .map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleSlug(cat.slug)}
                  className="inline-flex items-center gap-1 rounded-full bg-rd-primary px-2.5 py-1 text-xs font-medium text-white"
                >
                  {cat.name}
                  <X className="h-3 w-3" />
                </button>
              ))}
          </div>
        )}
      </div>

      {/* Desktop Clickable Pills (>= 768px) */}
      <div
        role="group"
        aria-label="Filter by vehicle category"
        className="hidden flex-wrap items-center gap-2 md:flex"
      >
        <button
          type="button"
          aria-pressed={selectedSlugs.length === 0}
          onClick={() => onChange([])}
          className={`${baseClass} ${selectedSlugs.length === 0 ? activeClass : idleClass}`}
        >
          {allLabel}
        </button>

        {visibleCategories.map((cat) => {
          const active = selectedSlugs.includes(cat.slug)
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={active}
              onClick={() => toggleSlug(cat.slug)}
              className={`${baseClass} ${active ? activeClass : idleClass}`}
            >
              <span>{cat.name}</span>
              {typeof cat.cars_count === 'number' && (
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-xs leading-none tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-rd-surface-mid text-rd-muted'
                  }`}
                >
                  {cat.cars_count}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

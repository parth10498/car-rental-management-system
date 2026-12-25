import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, X } from 'lucide-react'

export interface MultiSelectOption {
  value: string
  label: string
  meta?: string | number
}

interface MultiSelectDropdownProps {
  label: string
  options: MultiSelectOption[]
  selected: string[]
  onChange: (next: string[]) => void
  placeholder?: string
  showChips?: boolean
  className?: string
}

export function MultiSelectDropdown({
  label,
  options,
  selected,
  onChange,
  placeholder,
  showChips = false,
  className = '',
}: MultiSelectDropdownProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const toggle = (value: string) => {
    if (selected.includes(value)) {
      onChange(selected.filter((v) => v !== value))
    } else {
      onChange([...selected, value])
    }
  }

  const allValues = options.map((o) => o.value)
  const allSelected = options.length > 0 && selected.length === options.length

  const displayText =
    selected.length === 0
      ? placeholder || `All ${label}`
      : selected.length === 1
        ? options.find((o) => o.value === selected[0])?.label ?? `1 selected`
        : `${label} (${selected.length})`

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-sm border px-3 py-2 text-left text-sm transition focus:outline-none ${
          selected.length > 0
            ? 'border-rd-primary bg-rd-primary-soft/35 font-medium text-rd-primary'
            : 'border-rd-border bg-rd-bg text-rd-ink hover:border-rd-primary'
        }`}
      >
        <span className="truncate">{displayText}</span>
        <span className="flex shrink-0 items-center gap-1.5">
          {selected.length > 0 && (
            <span className="rounded-full bg-rd-primary px-1.5 py-0.5 font-mono text-[11px] font-semibold leading-none text-white tabular-nums">
              {selected.length}
            </span>
          )}
          <ChevronDown className={`h-4 w-4 text-rd-muted transition ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          aria-multiselectable="true"
          aria-label={`Select ${label}`}
          className="rd-sticky-shadow absolute left-0 right-0 z-40 mt-1.5 min-w-[220px] rounded-xl border border-rd-border bg-rd-card p-2"
        >
          {options.length === 0 ? (
            <p className="px-3 py-2 text-xs text-rd-muted">No options available.</p>
          ) : (
            <div className="max-h-56 space-y-0.5 overflow-y-auto">
              {options.map((opt) => {
                const checked = selected.includes(opt.value)
                return (
                  <label
                    key={opt.value}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm transition ${
                      checked
                        ? 'bg-rd-primary-soft/50 font-medium text-rd-primary'
                        : 'text-rd-ink hover:bg-rd-surface-low'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggle(opt.value)}
                        className="sr-only"
                      />
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${
                          checked ? 'border-rd-primary bg-rd-primary text-white' : 'border-rd-border bg-rd-card'
                        }`}
                      >
                        {checked && <Check className="h-3 w-3" />}
                      </span>
                      <span className="truncate">{opt.label}</span>
                    </span>
                    {opt.meta !== undefined && (
                      <span className="shrink-0 rounded-full bg-rd-surface-mid px-1.5 py-0.5 font-mono text-[11px] text-rd-muted tabular-nums">
                        {opt.meta}
                      </span>
                    )}
                  </label>
                )
              })}
            </div>
          )}

          <div className="mt-2 flex items-center justify-between gap-2 border-t border-rd-surface-mid px-1.5 pt-2 text-xs">
            <button
              type="button"
              disabled={options.length === 0}
              onClick={() => onChange(allSelected ? [] : allValues)}
              className="cursor-pointer font-semibold text-rd-secondary hover:text-rd-primary disabled:opacity-40"
            >
              {allSelected ? 'Deselect all' : 'Select all'}
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={selected.length === 0}
                onClick={() => onChange([])}
                className="cursor-pointer font-medium text-rd-muted hover:text-rd-ink disabled:opacity-40"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="cursor-pointer rounded-sm bg-rd-primary px-2.5 py-1 font-semibold text-white hover:bg-rd-primary-hover"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {showChips && selected.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {options
            .filter((o) => selected.includes(o.value))
            .map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => toggle(opt.value)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-rd-primary px-2.5 py-0.5 text-xs font-medium text-white hover:bg-rd-primary-hover"
              >
                {opt.label}
                <X className="h-3 w-3" />
              </button>
            ))}
        </div>
      )}
    </div>
  )
}

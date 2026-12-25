import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { PaginationMeta } from '../types/api'

interface PaginationControlsProps {
  meta?: PaginationMeta
  onPageChange: (page: number) => void
  onPerPageChange?: (perPage: number) => void
  perPageOptions?: number[]
  alwaysShow?: boolean
}

function buildPageNumbers(current: number, last: number): (number | 'ellipsis')[] {
  if (last <= 7) {
    return Array.from({ length: last }, (_, idx) => idx + 1)
  }

  const pages: (number | 'ellipsis')[] = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(last - 1, current + 1)

  if (start > 2) pages.push('ellipsis')
  for (let p = start; p <= end; p++) pages.push(p)
  if (end < last - 1) pages.push('ellipsis')
  pages.push(last)

  return pages
}

export function PaginationControls({
  meta,
  onPageChange,
  onPerPageChange,
  perPageOptions = [5, 10, 15, 25, 50],
  alwaysShow = false,
}: PaginationControlsProps) {
  if (!meta) return null
  if (!alwaysShow && meta.last_page <= 1) return null
  if (meta.total === 0) return null

  const pages = buildPageNumbers(meta.current_page, meta.last_page)

  return (
    <nav
      aria-label="Pagination"
      className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-stone-200 pt-4 text-sm text-stone-600"
    >
      <div className="flex flex-wrap items-center gap-3">
        <span>
          Showing <strong className="text-stone-900">{meta.from ?? 0}</strong>–
          <strong className="text-stone-900">{meta.to ?? 0}</strong> of{' '}
          <strong className="text-stone-900">{meta.total}</strong>
        </span>

        {onPerPageChange && (
          <label className="inline-flex items-center gap-1.5 text-xs text-stone-600">
            <span>Rows:</span>
            <select
              aria-label="Rows per page"
              value={meta.per_page}
              onChange={(e) => onPerPageChange(Number(e.target.value))}
              className="rounded-md border border-stone-300 bg-white px-2 py-1 text-xs font-medium text-stone-800 focus:border-amber-600 focus:outline-none"
            >
              {perPageOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={meta.current_page <= 1}
          onClick={() => onPageChange(meta.current_page - 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Prev
        </button>

        {pages.map((entry, idx) =>
          entry === 'ellipsis' ? (
            <span key={`ellipsis-${idx}`} className="px-1.5 text-xs text-stone-400">
              &hellip;
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              onClick={() => onPageChange(entry)}
              aria-current={entry === meta.current_page ? 'page' : undefined}
              className={`min-w-[32px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                entry === meta.current_page
                  ? 'border-stone-900 bg-stone-900 text-white'
                  : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              {entry}
            </button>
          ),
        )}

        <button
          type="button"
          disabled={meta.current_page >= meta.last_page}
          onClick={() => onPageChange(meta.current_page + 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </nav>
  )
}

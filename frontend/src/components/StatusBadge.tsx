import type { BookingStatus, CarStatus, EnquiryStatus } from '../types/api'

type AnyStatus = BookingStatus | CarStatus | EnquiryStatus | 'blocked'

const styles: Record<AnyStatus, string> = {
  pending: 'bg-amber-100 text-amber-900 border-amber-200',
  confirmed: 'bg-emerald-100 text-emerald-900 border-emerald-200',
  completed: 'bg-sky-100 text-sky-900 border-sky-200',
  rejected: 'bg-rose-100 text-rose-900 border-rose-200',
  cancelled: 'bg-stone-200 text-stone-800 border-stone-300',
  draft: 'bg-stone-100 text-stone-700 border-stone-200',
  published: 'bg-emerald-100 text-emerald-900 border-emerald-200',
  archived: 'bg-zinc-200 text-zinc-700 border-zinc-300',
  new: 'bg-amber-100 text-amber-900 border-amber-200',
  read: 'bg-stone-100 text-stone-700 border-stone-200',
  resolved: 'bg-emerald-100 text-emerald-900 border-emerald-200',
  blocked: 'bg-rose-100 text-rose-900 border-rose-200',
}

export function StatusBadge({ status }: { status: AnyStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
        styles[status] ?? 'bg-stone-100 text-stone-800 border-stone-200'
      }`}
    >
      {status}
    </span>
  )
}

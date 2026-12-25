import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/react/daygrid'
import listPlugin from '@fullcalendar/react/list'
import interactionPlugin from '@fullcalendar/react/interaction'
import breezyThemePlugin from '@fullcalendar/react/themes/breezy'
import '@fullcalendar/react/skeleton.css'
import '@fullcalendar/react/themes/breezy/theme.css'
import '@fullcalendar/react/themes/breezy/palettes/amber.css'
import { fetchAdminCalendar, fetchAdminCars } from '../../api/endpoints'
import { queryKeys } from '../../api/queryKeys'
import { MultiSelectDropdown } from '../../components/MultiSelectDropdown'
import { PageMeta } from '../../components/PageMeta'
import { ErrorState } from '../../components/StateFeedback'
import type { CalendarEvent } from '../../types/api'

const eventColors: Record<string, { bg: string; border: string; text: string }> = {
  confirmed: { bg: '#004541', border: '#003733', text: '#ffffff' },
  completed: { bg: '#0369a1', border: '#075985', text: '#ffffff' },
  pending: { bg: '#fef3c7', border: '#d97706', text: '#78350f' },
  blocked: { bg: '#ba1a1a', border: '#93000a', text: '#ffffff' },
}

export function AdminCalendarPage() {
  const navigate = useNavigate()
  const [selectedCarIds, setSelectedCarIds] = useState<string[]>([])
  const [range, setRange] = useState<{ start?: string; end?: string }>({})

  const carsQuery = useQuery({
    queryKey: queryKeys.adminCars({ per_page: 50 }),
    queryFn: () => fetchAdminCars({ per_page: 50 }),
  })

  const queryCarId = selectedCarIds.length === 1 ? selectedCarIds[0] : undefined
  const calendarQuery = useQuery({
    queryKey: queryKeys.adminCalendar({ car_id: queryCarId, ...range }),
    queryFn: () => fetchAdminCalendar({ car_id: queryCarId, ...range }),
  })

  const fcEvents = useMemo(() => {
    const raw = calendarQuery.data ?? []
    const filtered =
      selectedCarIds.length > 0
        ? raw.filter((ev) => ev.car_id == null || selectedCarIds.includes(String(ev.car_id)))
        : raw

    return filtered.map((ev: CalendarEvent) => {
      const style = eventColors[ev.status] ?? eventColors.confirmed
      return {
        id: ev.id,
        title: ev.title,
        start: ev.start,
        end: ev.end, // Already exclusive (+1 day) from backend
        allDay: true,
        backgroundColor: style.bg,
        borderColor: style.border,
        textColor: style.text,
        extendedProps: ev,
      }
    })
  }, [calendarQuery.data, selectedCarIds])

  const vehicleOptions = (carsQuery.data?.data ?? []).map((c) => ({
    value: String(c.id),
    label: c.name,
  }))

  return (
    <div className="space-y-6">
      <PageMeta title="Fleet Calendar — Admin" />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-rd-secondary">Dispatch Schedule</p>
          <h1 className="mt-0.5 font-serif text-3xl font-semibold text-rd-ink">Fleet Calendar</h1>
          <p className="mt-1 text-sm text-rd-muted">
            Confirmed bookings, maintenance blocks, and pending requests (pending does not lock inventory).
          </p>
        </div>

        <div className="w-full sm:w-64">
          <MultiSelectDropdown
            label="Vehicles"
            options={vehicleOptions}
            selected={selectedCarIds}
            onChange={setSelectedCarIds}
            placeholder="All Vehicles"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2.5 text-xs font-medium">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BBDCD8] bg-rd-tertiary-soft px-3 py-1 text-rd-tertiary">
          <span className="h-2.5 w-2.5 rounded-full bg-rd-tertiary" /> Confirmed
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400 bg-amber-100 px-3 py-1 text-amber-900">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Pending Request
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300 bg-sky-100 px-3 py-1 text-sky-900">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-700" /> Completed
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 bg-rose-100 px-3 py-1 text-rose-900">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-700" /> Maintenance Block
        </span>
      </div>

      {calendarQuery.isError ? (
        <ErrorState message="Failed to load calendar events." onRetry={() => calendarQuery.refetch()} />
      ) : (
        <div className="overflow-hidden rounded-xl border border-rd-border bg-rd-card p-4 sm:p-5">
          <FullCalendar
            plugins={[breezyThemePlugin, dayGridPlugin, listPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right: 'dayGridMonth,dayGridWeek,listMonth',
            }}
            events={fcEvents}
            dayMaxEvents={3}
            nowIndicator
            height="auto"
            eventContent={(arg) => {
              const ev = arg.event.extendedProps as CalendarEvent
              const statusLabel = ev.status ? ev.status.charAt(0).toUpperCase() + ev.status.slice(1) : 'Event'
              const tooltipParts = [
                arg.event.title,
                `Status: ${statusLabel}`,
                ev.start ? `From: ${ev.start}` : null,
                ev.end ? `Until (excl.): ${ev.end}` : null,
                ev.kind === 'booking' ? 'Click to manage booking' : 'Click to view blocked dates',
              ].filter(Boolean)
              const tooltip = tooltipParts.join('\n')

              return (
                <div
                  title={tooltip}
                  className="w-full min-w-0 max-w-full overflow-hidden whitespace-normal break-words px-1 py-0.5 text-[11px] font-medium leading-tight"
                >
                  {arg.event.title}
                </div>
              )
            }}
            datesSet={(arg) => {
              const nextStart = arg.startStr.slice(0, 10)
              const nextEnd = arg.endStr.slice(0, 10)
              if (range.start !== nextStart || range.end !== nextEnd) {
                setRange({ start: nextStart, end: nextEnd })
              }
            }}
            eventClick={(info) => {
              const props = info.event.extendedProps as CalendarEvent
              if (props.kind === 'booking') {
                navigate(`/admin/bookings/${props.entity_id}`)
              } else {
                navigate('/admin/blocks')
              }
            }}
          />
        </div>
      )}
    </div>
  )
}

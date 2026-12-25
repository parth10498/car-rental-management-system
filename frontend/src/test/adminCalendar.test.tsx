import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AdminCalendarPage } from '../pages/admin/AdminCalendarPage'
import * as endpoints from '../api/endpoints'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('AdminCalendarPage (FullCalendar v7 Breezy)', () => {
  it('renders calendar views, status legend, and multi-select vehicle filter', async () => {
    vi.spyOn(endpoints, 'fetchAdminCars').mockResolvedValue({
      data: [],
      message: 'OK',
      links: { first: null, last: null, prev: null, next: null },
      meta: { current_page: 1, last_page: 1, per_page: 50, total: 0, from: null, to: null },
    })
    vi.spyOn(endpoints, 'fetchAdminCalendar').mockResolvedValue([])

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <AdminCalendarPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(screen.getByRole('heading', { name: 'Fleet Calendar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Vehicles' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous Month' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next Month' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Month view' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Week view' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'List view' })).toBeInTheDocument()
    expect(screen.getByText('Confirmed')).toBeInTheDocument()
    expect(screen.getByText('Maintenance Block')).toBeInTheDocument()
  })

  it('wraps long event titles inside the cell and attaches a descriptive tooltip', async () => {
    const todayIso = new Date().toISOString().slice(0, 10)
    const tomorrowDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10)
    const longTitle = 'Mercedes-Benz S-Class S450 — Wedding Booking CB-LONG123456 for Rajesh Patel'

    vi.spyOn(endpoints, 'fetchAdminCars').mockResolvedValue({
      data: [],
      message: 'OK',
      links: { first: null, last: null, prev: null, next: null },
      meta: { current_page: 1, last_page: 1, per_page: 50, total: 0, from: null, to: null },
    })
    vi.spyOn(endpoints, 'fetchAdminCalendar').mockResolvedValue([
      {
        id: 'booking-99',
        kind: 'booking',
        entity_id: 99,
        car_id: 1,
        car_name: 'Mercedes-Benz S-Class S450',
        title: longTitle,
        status: 'confirmed',
        start: todayIso,
        end: tomorrowDate,
        reference: 'CB-LONG123456',
        customer_name: 'Rajesh Patel',
        occasion_name: 'Wedding',
        start_date: todayIso,
        end_date: todayIso,
      },
    ])

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <AdminCalendarPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    const eventEl = await screen.findByText(longTitle)
    expect(eventEl.className).toContain('whitespace-normal')
    expect(eventEl.className).toContain('break-words')
    expect(eventEl.className).toContain('overflow-hidden')
    expect(eventEl).toHaveAttribute('title', expect.stringContaining(longTitle))
    expect(eventEl).toHaveAttribute('title', expect.stringContaining('Status: Confirmed'))
  })
})

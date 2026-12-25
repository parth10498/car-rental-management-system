import { describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CarCard } from '../components/CarCard'
import { timeSlotSchema } from '../schemas/forms'
import { computeEndTimeHHmm, computeSlotWindow, formatTime12h } from '../utils/format'
import type { Car } from '../types/api'

const carWithSlots: Car = {
  id: 2,
  category_id: 1,
  name: 'Mercedes-Benz S-Class',
  slug: 'mercedes-benz-s-class',
  make: 'Mercedes-Benz',
  model: 'S450',
  year: 2025,
  seats: 4,
  transmission: 'automatic',
  fuel_type: 'hybrid',
  color: 'Obsidian Black',
  description: 'Executive luxury sedan',
  daily_rate: '24000.00',
  status: 'published',
  is_featured: true,
  driver_required: true,
  driver_id: 1,
  archived_at: null,
  time_slots: [
    { id: 1, time_slot_id: 1, name: '3 Hours', slug: '3-hours', hours: 3, rate: '7200.00', effective_rate: '7200.00' },
    { id: 2, time_slot_id: 2, name: '6 Hours', slug: '6-hours', hours: 6, rate: '12000.00', effective_rate: '12000.00' },
    { id: 3, time_slot_id: 3, name: '12 Hours', slug: '12-hours', hours: 12, rate: '18000.00', effective_rate: '18000.00' },
    { id: 4, time_slot_id: 4, name: '24 Hours', slug: '24-hours', hours: 24, rate: '24000.00', effective_rate: '24000.00' },
  ],
}

describe('Dynamic Vehicle Time Slots', () => {
  it('updates price and booking link when clicking 3h, 6h, 12h, and 24h slots on CarCard', async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter>
        <CarCard car={carWithSlots} />
      </MemoryRouter>,
    )

    expect(screen.getByText('Slots:')).toBeInTheDocument()
    expect(screen.getByText(/24,000/)).toBeInTheDocument()
    expect(screen.getByText('per day')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '3h' }))
    expect(screen.getByText(/7,200/)).toBeInTheDocument()
    expect(screen.getByText('3 Hours')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Book Now' })).toHaveAttribute(
      'href',
      '/book/mercedes-benz-s-class?time_slot_id=1',
    )

    await user.click(screen.getByRole('button', { name: '6h' }))
    expect(screen.getByText(/12,000/)).toBeInTheDocument()
    expect(screen.getByText('6 Hours')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '12h' }))
    expect(screen.getByText(/18,000/)).toBeInTheDocument()
    expect(screen.getByText('12 Hours')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '24h' }))
    expect(screen.getByText(/24,000/)).toBeInTheDocument()
    expect(screen.getByText('24 Hours')).toBeInTheDocument()

    // Clicking active chip again returns to default per day view
    await user.click(screen.getByRole('button', { name: '24h' }))
    expect(screen.getByText('per day')).toBeInTheDocument()
  })

  it('validates dynamic timeSlotSchema inputs', () => {
    expect(timeSlotSchema.safeParse({ name: '8 Hours', hours: 8, is_active: true }).success).toBe(true)
    expect(timeSlotSchema.safeParse({ name: 'Bad', hours: 0, is_active: true }).success).toBe(false)
  })

  it('computes pickup-to-return time windows including midnight crossover', () => {
    expect(formatTime12h('10:00')).toBe('10:00 AM')
    expect(formatTime12h('13:00')).toBe('01:00 PM')
    expect(computeEndTimeHHmm('10:00', 3)).toEqual({ endTime: '13:00', dayOffset: 0 })
    expect(computeEndTimeHHmm('22:00', 6)).toEqual({ endTime: '04:00', dayOffset: 1 })
    expect(computeSlotWindow('2026-12-26', '23:30', 12)).toEqual({
      endDate: '2026-12-27',
      endTime: '11:30',
      dayOffset: 1,
    })
  })
})

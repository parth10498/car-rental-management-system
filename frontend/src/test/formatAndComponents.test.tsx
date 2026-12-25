import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { CarCard } from '../components/CarCard'
import { StatusBadge } from '../components/StatusBadge'
import { buildWhatsAppUrl, formatCurrency, inclusiveDaysCount } from '../utils/format'
import type { Car } from '../types/api'

describe('format helpers', () => {
  it('computes inclusive calendar days accurately', () => {
    expect(inclusiveDaysCount('2027-01-20', '2027-01-20')).toBe(1)
    expect(inclusiveDaysCount('2027-01-20', '2027-01-22')).toBe(3)
    expect(inclusiveDaysCount('2027-01-22', '2027-01-20')).toBe(0)
  })

  it('formats INR currency and builds WhatsApp links', () => {
    expect(formatCurrency('15000.00', 'INR')).toContain('15,000')
    expect(buildWhatsAppUrl('+91 97121 65616', 'Hello World')).toBe('https://wa.me/919712165616?text=Hello%20World')
  })
})

describe('CarCard and StatusBadge', () => {
  it('renders vehicle specs, category, and links', () => {
    const car: Car = {
      id: 1,
      category_id: 1,
      name: 'Rolls-Royce Ghost',
      slug: 'rolls-royce-ghost',
      make: 'Rolls-Royce',
      model: 'Ghost',
      year: 2024,
      seats: 4,
      transmission: 'automatic',
      fuel_type: 'petrol',
      color: 'White',
      description: 'Luxury sedan',
      daily_rate: '65000.00',
      status: 'published',
      is_featured: true,
      driver_required: false,
      driver_id: null,
      archived_at: null,
      category: { id: 1, name: 'Luxury Sedans', slug: 'luxury-sedans', description: null, is_active: true },
    }

    render(
      <MemoryRouter>
        <CarCard car={car} />
        <StatusBadge status="pending" />
      </MemoryRouter>,
    )

    expect(screen.getByText('Rolls-Royce Ghost')).toBeInTheDocument()
    expect(screen.getByText('Luxury Sedans')).toBeInTheDocument()
    expect(screen.getByText('Featured')).toBeInTheDocument()
    expect(screen.getByText('pending')).toBeInTheDocument()
  })
})

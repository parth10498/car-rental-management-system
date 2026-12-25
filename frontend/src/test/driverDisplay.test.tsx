import { describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import { CarCard } from '../components/CarCard'
import { adminCarSchema } from '../schemas/forms'
import type { Car } from '../types/api'

const baseCar: Car = {
  id: 1,
  category_id: 1,
  name: 'Rolls-Royce Ghost Extended',
  slug: 'rolls-royce-ghost-extended',
  make: 'Rolls-Royce',
  model: 'Ghost',
  year: 2024,
  seats: 4,
  transmission: 'automatic',
  fuel_type: 'petrol',
  color: 'Pearl White',
  description: 'Flagship wedding luxury sedan',
  daily_rate: '65000.00',
  status: 'published',
  is_featured: true,
  driver_required: true,
  driver_id: 10,
  driver: {
    id: 10,
    name: 'Rajesh Chauhan',
    experience_years: 14,
    languages: 'English, Hindi, Gujarati',
  },
  archived_at: null,
}

describe('Driver policy & CarCard display', () => {
  it('shows mandatory driver badge and assigned driver name when driver_required is true', () => {
    render(
      <MemoryRouter>
        <CarCard car={baseCar} />
      </MemoryRouter>,
    )

    expect(screen.getByText(/With Driver \(Mandatory\)/i)).toBeInTheDocument()
    expect(screen.getByText(/Driver mandatory/i)).toBeInTheDocument()
    expect(screen.getByText('Rajesh Chauhan')).toBeInTheDocument()
  })

  it('hides mandatory driver badge when driver_required is false', () => {
    render(
      <MemoryRouter>
        <CarCard car={{ ...baseCar, driver_required: false, driver_id: null, driver: null }} />
      </MemoryRouter>,
    )

    expect(screen.queryByText(/With Driver \(Mandatory\)/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Driver mandatory/i)).not.toBeInTheDocument()
  })

  it('requires selecting a driver in adminCarSchema when driver_required is true', () => {
    const missingDriver = adminCarSchema.safeParse({
      category_id: 1,
      name: 'Rolls-Royce Ghost',
      make: 'Rolls-Royce',
      model: 'Ghost',
      seats: 4,
      transmission: 'automatic',
      fuel_type: 'petrol',
      color: 'White',
      daily_rate: 50000,
      status: 'published',
      driver_required: true,
      driver_id: '',
    })

    expect(missingDriver.success).toBe(false)

    const validWithDriver = adminCarSchema.safeParse({
      category_id: 1,
      name: 'Rolls-Royce Ghost',
      make: 'Rolls-Royce',
      model: 'Ghost',
      seats: 4,
      transmission: 'automatic',
      fuel_type: 'petrol',
      color: 'White',
      daily_rate: 50000,
      status: 'published',
      driver_required: true,
      driver_id: 10,
    })

    expect(validWithDriver.success).toBe(true)

    const selfDrive = adminCarSchema.safeParse({
      category_id: 1,
      name: 'BMW Z4 Roadster',
      make: 'BMW',
      model: 'Z4',
      seats: 2,
      transmission: 'automatic',
      fuel_type: 'petrol',
      color: 'Black',
      daily_rate: 25000,
      status: 'published',
      driver_required: false,
      driver_id: '',
    })

    expect(selfDrive.success).toBe(true)
  })
})

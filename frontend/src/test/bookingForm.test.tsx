import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ToastProvider } from '../components/ToastContext'
import { BookCarPage } from '../pages/public/BookCarPage'
import * as endpoints from '../api/endpoints'

describe('BookCarPage validation and submission', () => {
  it('validates required fields and blocks submission when dates overlap unavailable dates', async () => {
    vi.spyOn(endpoints, 'fetchSiteSettings').mockResolvedValue({
      business_name: 'RoyalDrive Rentals',
      business_tagline: 'Curated Fleet',
      contact_phone: '+919712165616',
      contact_email: 'test@example.com',
      whatsapp_number: '+919712165616',
      business_address: 'Surat',
      timezone: 'Asia/Kolkata',
      currency: 'INR',
      max_rental_days: 30,
      allow_international_phone: false,
      hero_title: 'Hero',
      hero_subtitle: 'Sub',
      about_content: 'About',
      privacy_content: 'Privacy',
      terms_content: 'Terms',
    })

    vi.spyOn(endpoints, 'fetchPublicCar').mockResolvedValue({
      id: 1,
      category_id: 1,
      name: 'Mercedes S-Class',
      slug: 'mercedes-s-class',
      make: 'Mercedes-Benz',
      model: 'S450',
      year: 2025,
      seats: 4,
      transmission: 'automatic',
      fuel_type: 'hybrid',
      color: 'Black',
      description: 'Sedan',
      daily_rate: '24000.00',
      status: 'published',
      is_featured: true,
      driver_required: true,
      driver_id: 7,
      driver: {
        id: 7,
        name: 'Rajesh Chauhan',
        experience_years: 14,
        languages: 'English, Hindi, Gujarati',
      },
      archived_at: null,
      occasions: [{ id: 2, name: 'Wedding', slug: 'wedding', description: null, is_active: true }],
    })

    vi.spyOn(endpoints, 'fetchCarAvailability').mockResolvedValue({
      unavailable_dates: ['2027-02-10'],
      start_date: '2026-12-16',
      end_date: '2027-04-15',
    })

    vi.spyOn(endpoints, 'calculateCarQuote').mockResolvedValue({
      car_id: 1,
      occasion_id: 2,
      time_slot_id: null,
      time_slot_name: null,
      time_slot_hours: null,
      start_date: '2027-02-09',
      end_date: '2027-02-11',
      rental_days: 3,
      daily_rate: '24000.00',
      subtotal: '72000.00',
      fees: '0.00',
      discount: '0.00',
      total: '72000.00',
      currency: 'INR',
      is_available: true,
    })

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <ToastProvider>
          <MemoryRouter initialEntries={['/book/mercedes-s-class?start_date=2027-02-09&end_date=2027-02-11']}>
            <Routes>
              <Route path="/book/:slug" element={<BookCarPage />} />
            </Routes>
          </MemoryRouter>
        </ToastProvider>
      </QueryClientProvider>,
    )

    await waitFor(() => expect(screen.getByText('Mercedes S-Class')).toBeInTheDocument())
    expect(screen.getByText(/Customer Pickup Location for Driver/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Use Current GPS Pin/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/Pickup Google Maps Link/i)).toBeInTheDocument()
    expect(screen.getByText(/Selected dates are unavailable/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Submit Booking Request/i })).toBeDisabled()

    // Switch to open dates -> submit triggers validation errors on empty customer fields
    const user = userEvent.setup()
    const startInput = screen.getByLabelText(/Start Date/i)
    const endInput = screen.getByLabelText(/End Date/i)
    await user.clear(startInput)
    await user.type(startInput, '2027-02-15')
    await user.clear(endInput)
    await user.type(endInput, '2027-02-16')

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Submit Booking Request/i })).not.toBeDisabled(),
    )

    await user.click(screen.getByRole('button', { name: /Submit Booking Request/i }))
    await waitFor(() => expect(screen.getByText(/Name must be at least 2 characters/i)).toBeInTheDocument())
  })

  it('requires a driving license image when booking a self-drive vehicle without a driver', async () => {
    vi.restoreAllMocks()
    vi.spyOn(endpoints, 'fetchSiteSettings').mockResolvedValue({
      business_name: 'RoyalDrive Rentals',
      business_tagline: 'Curated Fleet',
      contact_phone: '+919712165616',
      contact_email: 'test@example.com',
      whatsapp_number: '+919712165616',
      business_address: '14 Dumas Road, Surat',
      timezone: 'Asia/Kolkata',
      currency: 'INR',
      max_rental_days: 30,
      allow_international_phone: false,
      hero_title: 'Hero',
      hero_subtitle: 'Sub',
      about_content: 'About',
      privacy_content: 'Privacy',
      terms_content: 'Terms',
    })

    vi.spyOn(endpoints, 'fetchPublicCar').mockResolvedValue({
      id: 9,
      category_id: 1,
      name: 'BMW Z4 M40i Roadster',
      slug: 'bmw-z4-m40i-roadster',
      make: 'BMW',
      model: 'Z4',
      year: 2024,
      seats: 2,
      transmission: 'automatic',
      fuel_type: 'petrol',
      color: 'Red',
      description: 'Self-drive roadster',
      daily_rate: '25000.00',
      status: 'published',
      is_featured: false,
      driver_required: false,
      driver_id: null,
      archived_at: null,
      occasions: [{ id: 2, name: 'Wedding', slug: 'wedding', description: null, is_active: true }],
    })

    vi.spyOn(endpoints, 'fetchCarAvailability').mockResolvedValue({
      unavailable_dates: [],
      start_date: '2026-12-16',
      end_date: '2027-04-15',
    })

    vi.spyOn(endpoints, 'calculateCarQuote').mockResolvedValue({
      car_id: 9,
      occasion_id: 2,
      time_slot_id: null,
      time_slot_name: null,
      time_slot_hours: null,
      start_date: '2027-02-15',
      end_date: '2027-02-16',
      rental_days: 2,
      daily_rate: '25000.00',
      subtotal: '50000.00',
      gst_percent: '18.00',
      gst_amount: '9000.00',
      fees: '0.00',
      discount: '0.00',
      total: '59000.00',
      currency: 'INR',
      is_available: true,
    })

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <ToastProvider>
          <MemoryRouter initialEntries={['/book/bmw-z4-m40i-roadster?start_date=2027-02-15&end_date=2027-02-16']}>
            <Routes>
              <Route path="/book/:slug" element={<BookCarPage />} />
            </Routes>
          </MemoryRouter>
        </ToastProvider>
      </QueryClientProvider>,
    )

    await waitFor(() => expect(screen.getByText('BMW Z4 M40i Roadster')).toBeInTheDocument())
    expect(screen.getByText(/GST \(18%\)/i)).toBeInTheDocument()
    expect(screen.getByText(/59,000/)).toBeInTheDocument()
    expect(screen.getByText(/Customer Driving License image is required/i)).toBeInTheDocument()

    const user = userEvent.setup()
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Submit Booking Request/i })).not.toBeDisabled(),
    )
    await user.selectOptions(screen.getByLabelText(/Occasion/i), '2')
    await user.type(screen.getByLabelText(/Full Name/i), 'Aarav Patel')
    await user.type(screen.getByLabelText(/Email Address/i), 'aarav@example.com')
    await user.type(screen.getByLabelText(/Mobile Number/i), '9876543210')
    await user.type(screen.getByLabelText(/Pickup Address/i), '14 Dumas Road, Surat')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: /Submit Booking Request/i }))

    await waitFor(() =>
      expect(
        screen.getAllByText(/Driving license image is required when booking a vehicle without a driver/i).length,
      ).toBeGreaterThan(0),
    )
  })
})

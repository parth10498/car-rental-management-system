import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AxiosError } from 'axios'
import { ToastProvider } from '../components/ToastContext'
import { AdminCarFormPage } from '../pages/admin/AdminCarFormPage'
import * as endpoints from '../api/endpoints'

beforeEach(() => {
  Object.defineProperty(URL, 'createObjectURL', {
    writable: true,
    value: vi.fn(() => 'blob:mock-preview'),
  })
  Object.defineProperty(URL, 'revokeObjectURL', {
    writable: true,
    value: vi.fn(),
  })

  vi.spyOn(endpoints, 'fetchAdminCategories').mockResolvedValue([
    { id: 1, name: 'Luxury Sedans', slug: 'luxury-sedans', description: null, is_active: true },
  ])
  vi.spyOn(endpoints, 'fetchAdminOccasions').mockResolvedValue([])
  vi.spyOn(endpoints, 'fetchAdminAmenities').mockResolvedValue([])
  vi.spyOn(endpoints, 'fetchAdminDrivers').mockResolvedValue([])
  vi.spyOn(endpoints, 'fetchAdminTimeSlots').mockResolvedValue([])
})

afterEach(() => {
  vi.restoreAllMocks()
})

function renderForm(initialPath: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={[initialPath]}>
          <Routes>
            <Route path="/admin/cars/new" element={<AdminCarFormPage />} />
            <Route path="/admin/cars/:id/edit" element={<AdminCarFormPage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  )
}

describe('AdminCarFormPage fleet image upload', () => {
  it('shows photo queue on create mode, rejects invalid files, and auto-uploads valid photos on save', async () => {
    vi.spyOn(endpoints, 'createAdminCar').mockResolvedValue({
      id: 42,
      category_id: 1,
      name: 'BMW 7 Series',
      slug: 'bmw-7-series',
      make: 'BMW',
      model: '740i',
      year: 2026,
      seats: 4,
      transmission: 'automatic',
      fuel_type: 'petrol',
      color: 'Black',
      description: null,
      daily_rate: '25000.00',
      status: 'draft',
      is_featured: false,
      driver_required: false,
      driver_id: null,
      archived_at: null,
      images: [],
    })
    vi.spyOn(endpoints, 'fetchAdminCar').mockResolvedValue({
      id: 42,
      category_id: 1,
      name: 'BMW 7 Series',
      slug: 'bmw-7-series',
      make: 'BMW',
      model: '740i',
      year: 2026,
      seats: 4,
      transmission: 'automatic',
      fuel_type: 'petrol',
      color: 'Black',
      description: null,
      daily_rate: '25000.00',
      status: 'draft',
      is_featured: false,
      driver_required: false,
      driver_id: null,
      archived_at: null,
      images: [],
    })
    const uploadSpy = vi.spyOn(endpoints, 'uploadCarImages').mockResolvedValue([])

    renderForm('/admin/cars/new')

    const fileInput = await screen.findByLabelText(/Upload vehicle photos/i)

    // Reject unsupported format
    const svg = new File(['<svg></svg>'], 'bad.svg', { type: 'image/svg+xml' })
    fireEvent.change(fileInput, { target: { files: [svg] } })
    expect(await screen.findByRole('alert')).toHaveTextContent(/not a supported format/i)

    // Queue valid JPEG
    const jpeg = new File(['jpeg-bytes'], 'front.jpg', { type: 'image/jpeg' })
    fireEvent.change(fileInput, { target: { files: [jpeg] } })
    expect(await screen.findByText(/\(1 \/ 8\)/)).toBeInTheDocument()
    expect(screen.getByText(/front\.jpg/i)).toBeInTheDocument()

    // Check required fields and submit create form
    fireEvent.change(screen.getByLabelText(/Display Name/i), { target: { value: 'BMW 7 Series' } })
    fireEvent.change(screen.getByLabelText(/Category \*/i), { target: { value: '1' } })
    fireEvent.change(screen.getByLabelText(/^Make/i), { target: { value: 'BMW' } })
    fireEvent.change(screen.getByLabelText(/^Model/i), { target: { value: '740i' } })
    fireEvent.change(screen.getByLabelText(/Daily Rate/i), { target: { value: '25000' } })
    fireEvent.change(screen.getByLabelText(/Color/i), { target: { value: 'Black' } })
    const driverToggle = screen.getByLabelText(/With Driver \(Mandatory for this vehicle\)/i)
    if ((driverToggle as HTMLInputElement).checked) {
      fireEvent.click(driverToggle)
    }
    fireEvent.click(screen.getByRole('button', { name: /Create Vehicle/i }))

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledWith(42, expect.any(FormData))
    })
  })

  it('surfaces exact server field validation errors inline on edit mode', async () => {
    vi.spyOn(endpoints, 'fetchAdminCar').mockResolvedValue({
      id: 7,
      category_id: 1,
      name: 'Audi A8',
      slug: 'audi-a8',
      make: 'Audi',
      model: 'A8 L',
      year: 2025,
      seats: 4,
      transmission: 'automatic',
      fuel_type: 'petrol',
      color: 'Silver',
      description: null,
      daily_rate: '22000.00',
      status: 'published',
      is_featured: false,
      driver_required: false,
      driver_id: null,
      archived_at: null,
      images: [],
    })

    const err = new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
      status: 422,
      statusText: 'Unprocessable Content',
      headers: {},
      config: {} as never,
      data: {
        message: 'The given data was invalid.',
        errors: {
          'images.0': ['The images.0 must be a valid JPEG, PNG, or WebP image.'],
        },
      },
    })
    vi.spyOn(endpoints, 'uploadCarImages').mockRejectedValue(err)

    renderForm('/admin/cars/7/edit')

    const fileInput = await screen.findByLabelText(/Upload vehicle photos/i)
    const jpeg = new File(['corrupt'], 'corrupt.jpg', { type: 'image/jpeg' })
    fireEvent.change(fileInput, { target: { files: [jpeg] } })

    expect(await screen.findByRole('alert')).toHaveTextContent(/must be a valid JPEG, PNG, or WebP image/i)
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ToastProvider } from '../components/ToastContext'
import { AdminCouponsPage } from '../pages/admin/AdminCouponsPage'
import * as endpoints from '../api/endpoints'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('AdminCouponsPage', () => {
  it('lists existing coupons and submits a new coupon offer', async () => {
    vi.spyOn(endpoints, 'fetchAdminCoupons').mockResolvedValue([
      {
        id: 1,
        code: 'ROYAL10',
        name: 'Royal 10% Off',
        description: 'Flat 10% discount',
        discount_type: 'percent',
        discount_value: '10.00',
        min_subtotal: '5000.00',
        max_discount: '2500.00',
        usage_limit: 50,
        used_count: 3,
        starts_at: null,
        expires_at: null,
        is_active: true,
      },
    ])

    const createSpy = vi.spyOn(endpoints, 'createAdminCoupon').mockResolvedValue({
      id: 2,
      code: 'FLAT1000',
      name: 'Festive Flat ₹1000',
      description: null,
      discount_type: 'fixed',
      discount_value: '1000.00',
      min_subtotal: '8000.00',
      max_discount: null,
      usage_limit: null,
      used_count: 0,
      starts_at: null,
      expires_at: null,
      is_active: true,
    })

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AdminCouponsPage />
        </ToastProvider>
      </QueryClientProvider>,
    )

    expect(await screen.findByText('ROYAL10')).toBeInTheDocument()
    expect(screen.getByText('Royal 10% Off')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/Coupon Code/i), { target: { value: 'flat1000' } })
    fireEvent.change(screen.getByLabelText(/Offer Name/i), { target: { value: 'Festive Flat ₹1000' } })
    fireEvent.change(screen.getByLabelText(/Discount Type/i), { target: { value: 'fixed' } })
    fireEvent.change(screen.getByLabelText(/Discount Amount/i), { target: { value: '1000' } })
    fireEvent.change(screen.getByLabelText(/Min Subtotal/i), { target: { value: '8000' } })
    fireEvent.click(screen.getByRole('button', { name: /Create Coupon/i }))

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'FLAT1000',
          name: 'Festive Flat ₹1000',
          discount_type: 'fixed',
          discount_value: 1000,
          min_subtotal: 8000,
          is_active: true,
        }),
      )
    })
  })
})

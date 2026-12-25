import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ToastProvider } from '../components/ToastContext'
import { AdminSettingsPage } from '../pages/admin/AdminSettingsPage'
import * as endpoints from '../api/endpoints'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('AdminSettingsPage webhook visibility', () => {
  it('hides the WhatsApp Auto-Lead Webhook configuration section from Admin Settings', async () => {
    vi.spyOn(endpoints, 'fetchAdminSettings').mockResolvedValue({
      business_name: 'RoyalDrive Rentals',
      business_tagline: 'Curated Fleet',
      contact_phone: '+919712165616',
      contact_email: 'concierge@royaldriverentals.example',
      whatsapp_number: '+919712165616',
      business_address: 'Surat, Gujarat',
      timezone: 'Asia/Kolkata',
      currency: 'INR',
      max_rental_days: 30,
      allow_international_phone: false,
      gst_percent: 18,
      whatsapp_lead_webhook_enabled: true,
      whatsapp_lead_webhook_url: 'https://hook.us2.make.com/example',
      whatsapp_lead_webhook_secret: '',
      hero_title: 'Hero',
      hero_subtitle: 'Subtitle',
      about_content: 'About',
      privacy_content: 'Privacy',
      terms_content: 'Terms',
    })

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AdminSettingsPage />
        </ToastProvider>
      </QueryClientProvider>,
    )

    expect(await screen.findByLabelText(/WhatsApp Number/i)).toHaveValue('+919712165616')
    expect(screen.queryByText(/WhatsApp Auto-Lead Webhook/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/Enable Auto-Lead Webhook/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/Webhook URL/i)).not.toBeInTheDocument()
  })
})

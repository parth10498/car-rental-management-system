import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { submitEnquiry } from '../../api/endpoints'
import { extractApiError } from '../../api/client'
import { PageMeta } from '../../components/PageMeta'
import { useToast } from '../../components/ToastContext'
import { useSiteSettings } from '../../hooks/useSiteSettings'
import { contactEnquirySchema, type ContactEnquiryFormValues } from '../../schemas/forms'
import { buildWhatsAppUrl } from '../../utils/format'

export function ContactPage() {
  const { data: settings } = useSiteSettings()
  const { notify } = useToast()
  const [submitted, setSubmitted] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ContactEnquiryFormValues>({
    resolver: zodResolver(contactEnquirySchema),
  })

  const onSubmit = async (values: ContactEnquiryFormValues) => {
    try {
      const res = await submitEnquiry(values)
      notify(res.message, 'success')
      setSubmitted(true)
      reset()
    } catch (err) {
      const apiErr = extractApiError(err)
      if (apiErr.errors) {
        Object.entries(apiErr.errors).forEach(([field, msgs]) => {
          if (field in values) {
            setError(field as keyof ContactEnquiryFormValues, { message: msgs[0] })
          }
        })
      }
      notify(apiErr.message, 'error')
    }
  }

  const brandName = settings?.business_name || 'RoyalDrive Rentals'
  const phone = settings?.contact_phone || '+919712165616'
  const email = settings?.contact_email || 'concierge@royaldriverentals.example'
  const whatsapp = settings?.whatsapp_number || phone
  const whatsappUrl = buildWhatsAppUrl(whatsapp, `Hello ${brandName}, I have an enquiry about car rentals.`)

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <PageMeta title={`Contact — ${brandName}`} description="Get in touch with our vehicle booking desk." />

      <h1 className="font-serif text-3xl font-bold text-stone-900">Contact Our Concierge</h1>
      <p className="mt-2 text-sm text-stone-600">
        Have a custom itinerary, multi-car wedding convoy, or corporate schedule? Send us an enquiry or chat on WhatsApp.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-stone-200 bg-white p-6">
            <h2 className="text-base font-semibold text-stone-900">Direct Channels</h2>
            <div className="mt-4 space-y-4 text-sm text-stone-700">
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 text-amber-700" />
                <div>
                  <span className="block text-xs text-stone-500">Phone</span>
                  <a href={`tel:${phone}`} className="font-medium hover:text-amber-700">{phone}</a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 text-amber-700" />
                <div>
                  <span className="block text-xs text-stone-500">Email</span>
                  <a href={`mailto:${email}`} className="font-medium hover:text-amber-700">{email}</a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 text-amber-700" />
                <div>
                  <span className="block text-xs text-stone-500">Garage &amp; Office</span>
                  <span>{settings?.business_address || 'Valod, Gujarat'}</span>
                </div>
              </div>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-500"
            >
              <MessageCircle className="h-4 w-4" />
              Chat on WhatsApp
            </a>
          </div>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm lg:col-span-7"
        >
          {submitted && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              Enquiry received! Our team will respond shortly.
            </div>
          )}

          <div>
            <label htmlFor="contact-name" className="block text-sm font-medium text-stone-800">
              Your Name <span className="text-rose-600">*</span>
            </label>
            <input
              id="contact-name"
              type="text"
              {...register('name')}
              className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
            />
            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="contact-email" className="block text-sm font-medium text-stone-800">
                Email <span className="text-rose-600">*</span>
              </label>
              <input
                id="contact-email"
                type="email"
                {...register('email')}
                className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
              />
              {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
            </div>

            <div>
              <label htmlFor="contact-phone" className="block text-sm font-medium text-stone-800">
                Phone (+91)
              </label>
              <input
                id="contact-phone"
                type="tel"
                {...register('phone')}
                placeholder="Optional"
                className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm focus:border-amber-600 focus:outline-none"
              />
              {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="contact-message" className="block text-sm font-medium text-stone-800">
              Message <span className="text-rose-600">*</span>
            </label>
            <textarea
              id="contact-message"
              rows={4}
              {...register('message')}
              placeholder="Tell us about your event date, preferred vehicles, and location..."
              className="mt-1.5 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-amber-600 focus:outline-none"
            />
            {errors.message && <p className="mt-1 text-xs text-rose-600">{errors.message.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-xl bg-stone-900 px-6 py-3 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
          >
            {isSubmitting ? 'Sending...' : 'Send Enquiry'}
          </button>
        </form>
      </div>
    </div>
  )
}

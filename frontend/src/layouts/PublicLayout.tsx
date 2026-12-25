import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { CarFront, Menu, MessageCircle, Phone, X } from 'lucide-react'
import { useSiteSettings } from '../hooks/useSiteSettings'
import { buildWhatsAppUrl } from '../utils/format'

export function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { data: settings } = useSiteSettings()

  const brandName = settings?.business_name || 'RoyalDrive Rentals'
  const phone = settings?.contact_phone || '+919712165616'
  const whatsapp = settings?.whatsapp_number || phone
  const whatsappHref = buildWhatsAppUrl(
    whatsapp,
    `Hello ${brandName}, I would like to enquire about booking a car for an upcoming occasion.`,
  )

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-1 py-1.5 text-sm font-medium transition border-b-2 ${
      isActive
        ? 'border-rd-primary text-rd-primary'
        : 'border-transparent text-rd-muted hover:text-rd-primary'
    }`

  return (
    <div className="flex min-h-screen flex-col bg-rd-bg text-rd-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-sm focus:bg-rd-primary focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b border-rd-border bg-rd-card">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3 text-rd-ink">
            <span className="flex h-10 w-10 items-center justify-center rounded-sm bg-rd-primary text-white">
              <CarFront className="h-5 w-5" />
            </span>
            <div>
              <span className="block font-serif text-lg font-semibold leading-tight tracking-tight text-rd-ink sm:text-xl">
                {brandName}
              </span>
              <span className="hidden text-[11px] font-semibold uppercase tracking-wider text-rd-muted sm:block">
                {settings?.business_tagline || 'Curated Luxury & Occasion Vehicles'}
              </span>
            </div>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-7 md:flex">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/cars" className={navLinkClass}>
              Fleet
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              About
            </NavLink>
            <NavLink to="/contact" className={navLinkClass}>
              Contact
            </NavLink>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-rd-tertiary bg-rd-card px-4 py-2 text-xs font-semibold text-rd-tertiary transition hover:bg-rd-surface-low"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </a>
            <Link
              to="/cars"
              className="rounded-sm bg-rd-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rd-primary-hover"
            >
              Browse Fleet
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="rounded-sm border border-rd-border p-2 text-rd-ink hover:bg-rd-surface-low md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-rd-border bg-rd-card px-4 py-4 md:hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
              <NavLink to="/" end className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Home
              </NavLink>
              <NavLink to="/cars" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Fleet
              </NavLink>
              <NavLink to="/about" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                About
              </NavLink>
              <NavLink to="/contact" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Contact
              </NavLink>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-rd-tertiary px-4 py-2.5 text-sm font-semibold text-white"
              >
                <MessageCircle className="h-4 w-4" />
                Chat on WhatsApp
              </a>
            </nav>
          </div>
        )}
      </header>

      <main id="main-content" className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[#2A2A28] bg-rd-dark text-[#E4E2DE]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div>
            <div className="flex items-center gap-2.5 text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-rd-primary text-white">
                <CarFront className="h-4 w-4" />
              </span>
              <span className="font-serif text-lg font-semibold">{brandName}</span>
            </div>
            <p className="mt-3 text-sm text-[#CFCAC4]">
              {settings?.business_tagline || 'Curated Luxury & Occasion Vehicles'}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#A8A19A]">{settings?.business_address}</p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-rd-dark-accent">Explore</h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li>
                <Link to="/cars" className="text-[#CFCAC4] transition hover:text-white">
                  Browse All Cars
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-[#CFCAC4] transition hover:text-white">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-[#CFCAC4] transition hover:text-white">
                  Contact Concierge
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-rd-dark-accent">Policies &amp; Access</h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li>
                <Link to="/privacy" className="text-[#CFCAC4] transition hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-[#CFCAC4] transition hover:text-white">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="text-[#CFCAC4] transition hover:text-white">
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-rd-dark-accent">Direct Desk</h3>
            <div className="mt-3 space-y-3 text-sm">
              <a href={`tel:${phone}`} className="flex items-center gap-2 font-mono text-[#E4E2DE] hover:text-white">
                <Phone className="h-4 w-4 text-rd-dark-accent" />
                {phone}
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-rd-tertiary px-4 py-2 text-xs font-semibold text-white transition hover:bg-rd-tertiary-hover"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp Enquiry
              </a>
            </div>
          </div>
        </div>
        <div className="border-t border-[#2A2A28] px-4 py-4 text-center text-xs text-[#A8A19A]">
          &copy; {new Date().getFullYear()} {brandName}. All rights reserved. Manual booking confirmation applies.
        </div>
      </footer>
    </div>
  )
}

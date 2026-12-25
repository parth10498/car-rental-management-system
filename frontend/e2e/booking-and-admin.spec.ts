import { expect, test } from '@playwright/test'

test.describe('Car Booking & Admin End-to-End Flows', () => {
  test('guest browses fleet, submits booking request, and admin confirms it', async ({ page, browserName }) => {
    void browserName
    // 1. Public Homepage
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByText('Featured Fleet')).toBeVisible()

    // 2. Navigate to Fleet & open a published car
    await page.getByRole('link', { name: /View all vehicles/i }).click()
    await expect(page).toHaveURL(/\/cars/)
    const carLink = page.getByRole('link', { name: 'Rolls-Royce Ghost Extended', exact: true })
    await expect(carLink).toBeVisible({ timeout: 10_000 })

    await carLink.click()
    await expect(page).toHaveURL(/\/cars\/rolls-royce-ghost-extended/)

    // 3. Proceed to Book Car with unique far-future dates per viewport project
    const dayOffset = test.info().project.name === 'mobile-360' ? 60 : 50
    const startDt = new Date(Date.now() + dayOffset * 86_400_000).toISOString().slice(0, 10)
    const endDt = new Date(Date.now() + (dayOffset + 1) * 86_400_000).toISOString().slice(0, 10)

    await page.getByRole('link', { name: 'Request Booking' }).click()
    await expect(page).toHaveURL(/\/book\/rolls-royce-ghost-extended/)

    await page.getByLabel(/Start Date/i).fill(startDt)
    await page.getByLabel(/End Date/i).fill(endDt)
    await page.getByLabel(/Full Name/i).fill('Playwright Guest')
    await page.getByLabel(/Email Address/i).fill('pw.guest@example.com')
    await page.getByLabel(/Mobile Number/i).fill('9876543210')
    await page.getByLabel(/Pickup Address/i).fill('Grand Hotel, Dumas Road, Surat')
    await page.getByRole('checkbox').check()

    await page.getByRole('button', { name: /Submit Booking Request/i }).click()
    await expect(page).toHaveURL(/\/booking\/success/)
    await expect(page.getByRole('heading', { name: 'Booking Request Received' })).toBeVisible()

    const refText = await page.locator('span.font-mono').first().innerText()
    expect(refText).toMatch(/^CB-[A-Z0-9]+$/)

    // 4. Mobile 360px layout check: no horizontal overflow
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(overflow).toBe(false)

    // 5. Admin Login & Booking Confirmation (on desktop project)
    if (test.info().project.name === 'chromium') {
      await page.goto('/admin/login')
      await page.getByLabel(/Email Address/i).fill('admin@royaldriverentals.example')
      await page.getByLabel(/Password/i).fill('ChangeMeNow!123')
      await page.getByRole('button', { name: /Sign In/i }).click()

      await expect(page).toHaveURL(/\/admin$/)
      await expect(page.getByRole('heading', { name: 'Operations Overview' })).toBeVisible()

      await page.getByRole('link', { name: 'Bookings' }).first().click()
      await expect(page).toHaveURL(/\/admin\/bookings/)
      await page.getByPlaceholder(/Ref, customer/i).fill(refText)
      await expect(page.getByText(refText)).toBeVisible()

      await page.getByRole('link', { name: 'Manage' }).first().click()
      await expect(page).toHaveURL(/\/admin\/bookings\/\d+/)
      await page.getByRole('button', { name: /Confirm Booking/i }).click()
      await page.getByRole('dialog').getByRole('button', { name: /^Confirm$/i }).click()

      await expect(page.getByText('confirmed').first()).toBeVisible()

      // Check calendar renders cleanly
      await page.getByRole('link', { name: 'Calendar' }).first().click()
      await expect(page).toHaveURL(/\/admin\/calendar/)
      await expect(page.getByRole('heading', { name: 'Fleet Calendar' })).toBeVisible()
    }
  })
})

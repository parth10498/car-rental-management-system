export function formatCurrency(amount: string | number, currency = 'INR'): string {
  const numeric = typeof amount === 'string' ? Number.parseFloat(amount) : amount
  if (Number.isNaN(numeric)) {
    return `${currency} 0.00`
  }

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(numeric)
}

export function todayBusinessDate(timeZone = 'Asia/Kolkata'): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026'
  const month = parts.find((p) => p.type === 'month')?.value ?? '01'
  const day = parts.find((p) => p.type === 'day')?.value ?? '01'
  return `${year}-${month}-${day}`
}

export function addDaysToYmd(ymd: string, days: number): string {
  const [y, m, d] = ymd.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days))
  return dt.toISOString().slice(0, 10)
}

export function inclusiveDaysCount(startYmd: string, endYmd: string): number {
  if (!startYmd || !endYmd) return 0
  const start = Date.parse(`${startYmd}T00:00:00Z`)
  const end = Date.parse(`${endYmd}T00:00:00Z`)
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return 0
  return Math.round((end - start) / 86_400_000) + 1
}

export function buildWhatsAppUrl(phoneNumber: string, text: string): string {
  const digits = phoneNumber.replace(/[^\d]/g, '')
  const encoded = encodeURIComponent(text)
  return `https://wa.me/${digits}?text=${encoded}`
}

export function formatReadableDate(ymd: string): string {
  if (!ymd) return ''
  const [y, m, d] = ymd.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

export function formatTime12h(hhmm?: string | null): string {
  if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return ''
  const [hStr, mStr] = hhmm.split(':')
  const h = Number(hStr)
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 === 0 ? 12 : h % 12
  return `${String(hour12).padStart(2, '0')}:${mStr} ${suffix}`
}

export function computeEndTimeHHmm(pickupTime: string, hours: number): { endTime: string; dayOffset: number } {
  if (!/^\d{2}:\d{2}$/.test(pickupTime)) {
    return { endTime: '', dayOffset: 0 }
  }
  const [h, m] = pickupTime.split(':').map(Number)
  const totalMinutes = h * 60 + m + Math.max(1, hours) * 60
  const dayOffset = Math.floor(totalMinutes / 1440)
  const rem = totalMinutes % 1440
  const endH = Math.floor(rem / 60)
  const endM = rem % 60
  return {
    endTime: `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`,
    dayOffset,
  }
}

export function computeSlotWindow(
  startYmd: string,
  pickupTime: string,
  hours: number,
): { endDate: string; endTime: string; dayOffset: number } {
  const { endTime, dayOffset } = computeEndTimeHHmm(pickupTime, hours)
  if (!startYmd || !endTime) {
    return { endDate: startYmd, endTime, dayOffset: 0 }
  }
  const effectiveOffset = endTime === '00:00' && dayOffset > 0 ? dayOffset - 1 : dayOffset
  return {
    endDate: addDaysToYmd(startYmd, effectiveOffset),
    endTime,
    dayOffset: effectiveOffset,
  }
}

export const PICKUP_TIME_OPTIONS: { value: string; label: string }[] = Array.from({ length: 36 }, (_, idx) => {
  const totalMinutes = 6 * 60 + idx * 30 // 06:00 AM to 11:30 PM
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0')
  const mm = String(totalMinutes % 60).padStart(2, '0')
  const value = `${hh}:${mm}`
  return { value, label: formatTime12h(value) }
})

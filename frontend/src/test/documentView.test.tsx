import { describe, expect, it, vi } from 'vitest'
import { apiClient } from '../api/client'
import { adminBookingDocumentPath, adminDriverDocumentPath, openAdminDocument } from '../api/endpoints'

describe('Authenticated admin document viewer', () => {
  it('fetches private documents through apiClient blob and opens object URL without rel=noreferrer breaks', async () => {
    const spyGet = vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: new Blob(['fake-image'], { type: 'image/jpeg' }),
      headers: { 'content-type': 'image/jpeg' },
    })

    const createUrlMock = vi.fn().mockReturnValue('blob:http://localhost:5173/doc-123')
    const revokeUrlMock = vi.fn()
    Object.defineProperty(URL, 'createObjectURL', { value: createUrlMock, writable: true })
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeUrlMock, writable: true })

    const openSpy = vi.spyOn(window, 'open').mockReturnValue({} as Window)

    await openAdminDocument(adminDriverDocumentPath(4, 'license'), 'driver-4-license')

    expect(spyGet).toHaveBeenCalledWith('/admin/drivers/4/documents/license', { responseType: 'blob' })
    expect(createUrlMock).toHaveBeenCalled()
    expect(openSpy).toHaveBeenCalledWith('blob:http://localhost:5173/doc-123', '_blank', 'noopener,noreferrer')
    expect(adminBookingDocumentPath(9, 'aadhaar')).toBe('/admin/bookings/9/documents/aadhaar')
  })
})

import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { FleetImage } from '../components/FleetImage'

describe('FleetImage', () => {
  it('renders foreground image with object-contain and keeps ambient backdrop aria-hidden', () => {
    const { container } = render(
      <FleetImage
        src="/storage/cars/1/portrait-photo.jpg"
        alt="Rolls-Royce Ghost"
        className="aspect-[16/10] w-full"
      />,
    )

    // Only one accessible image role should be exposed
    const accessibleImages = screen.getAllByRole('img')
    expect(accessibleImages).toHaveLength(1)
    expect(accessibleImages[0]).toHaveAttribute('alt', 'Rolls-Royce Ghost')
    expect(accessibleImages[0].className).toContain('object-contain')

    // Decorative ambient backdrop should be aria-hidden with blur
    const backdrop = container.querySelector('img[aria-hidden="true"]')
    expect(backdrop).toBeInTheDocument()
    expect(backdrop?.className).toContain('blur-xl')
  })
})

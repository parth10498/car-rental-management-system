import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CategoryFilterBar } from '../components/CategoryFilterBar'
import type { Category } from '../types/api'

const sampleCategories: Category[] = [
  { id: 1, name: 'Luxury Sedans', slug: 'luxury-sedans', description: null, is_active: true, cars_count: 3 },
  { id: 2, name: 'Vintage Classics', slug: 'vintage-classics', description: null, is_active: true, cars_count: 1 },
  { id: 3, name: 'Convertibles', slug: 'convertibles', description: null, is_active: true, cars_count: 1 },
]

describe('CategoryFilterBar', () => {
  it('supports multi-select via desktop pills', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()

    const { rerender } = render(
      <CategoryFilterBar categories={sampleCategories} selectedSlugs={[]} onChange={onChange} />,
    )

    const desktopGroup = screen.getByRole('group', { name: 'Filter by vehicle category' })

    expect(within(desktopGroup).getByRole('button', { name: /All Categories/i })).toHaveAttribute('aria-pressed', 'true')
    await user.click(within(desktopGroup).getByRole('button', { name: /Vintage Classics/i }))
    expect(onChange).toHaveBeenCalledWith(['vintage-classics'])

    rerender(
      <CategoryFilterBar
        categories={sampleCategories}
        selectedSlugs={['vintage-classics']}
        onChange={onChange}
      />,
    )
    expect(within(desktopGroup).getByRole('button', { name: /Vintage Classics/i })).toHaveAttribute('aria-pressed', 'true')

    await user.click(within(desktopGroup).getByRole('button', { name: /Convertibles/i }))
    expect(onChange).toHaveBeenLastCalledWith(['vintage-classics', 'convertibles'])

    await user.click(within(desktopGroup).getByRole('button', { name: /All Categories/i }))
    expect(onChange).toHaveBeenLastCalledWith([])
  })

  it('supports multi-select via mobile dropdown listbox', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()

    const { rerender } = render(
      <CategoryFilterBar categories={sampleCategories} selectedSlugs={[]} onChange={onChange} />,
    )

    const trigger = screen.getByRole('button', { name: /Vehicle Categories/i })
    await user.click(trigger)

    const listbox = screen.getByRole('listbox', { name: /Select vehicle categories/i })
    expect(listbox).toBeInTheDocument()

    await user.click(within(listbox).getByLabelText(/Luxury Sedans/i))
    expect(onChange).toHaveBeenCalledWith(['luxury-sedans'])

    rerender(
      <CategoryFilterBar
        categories={sampleCategories}
        selectedSlugs={['luxury-sedans', 'convertibles']}
        onChange={onChange}
      />,
    )
    expect(screen.getByRole('button', { name: /Vehicle Categories/i })).toHaveTextContent('2 categories selected')

    await user.click(within(listbox).getByRole('button', { name: /Clear all/i }))
    expect(onChange).toHaveBeenLastCalledWith([])
  })

  it('hides categories with zero vehicles from desktop pills and mobile dropdown', async () => {
    const user = userEvent.setup()
    const categoriesWithEmpty: Category[] = [
      ...sampleCategories,
      { id: 4, name: 'Zero Fleet', slug: 'zero-fleet', description: null, is_active: true, cars_count: 0 },
    ]

    render(
      <CategoryFilterBar categories={categoriesWithEmpty} selectedSlugs={[]} onChange={vi.fn()} />,
    )

    const desktopGroup = screen.getByRole('group', { name: 'Filter by vehicle category' })
    expect(within(desktopGroup).getByRole('button', { name: /Luxury Sedans/i })).toBeInTheDocument()
    expect(within(desktopGroup).queryByRole('button', { name: /Zero Fleet/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Vehicle Categories/i }))
    const listbox = screen.getByRole('listbox', { name: /Select vehicle categories/i })
    expect(within(listbox).queryByText(/Zero Fleet/i)).not.toBeInTheDocument()
  })
})

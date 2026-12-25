import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MultiSelectDropdown } from '../components/MultiSelectDropdown'

const OPTIONS = [
  { value: 'published', label: 'Published', meta: 5 },
  { value: 'draft', label: 'Draft', meta: 2 },
  { value: 'archived', label: 'Archived', meta: 1 },
]

describe('MultiSelectDropdown', () => {
  it('toggles individual items, supports Select all and Clear, and removes chips', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()

    const { rerender } = render(
      <MultiSelectDropdown
        label="Statuses"
        options={OPTIONS}
        selected={[]}
        onChange={onChange}
        showChips
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Statuses' }))
    const listbox = screen.getByRole('listbox', { name: 'Select Statuses' })

    await user.click(within(listbox).getByLabelText(/Published/i))
    expect(onChange).toHaveBeenCalledWith(['published'])

    await user.click(within(listbox).getByRole('button', { name: /Select all/i }))
    expect(onChange).toHaveBeenLastCalledWith(['published', 'draft', 'archived'])

    rerender(
      <MultiSelectDropdown
        label="Statuses"
        options={OPTIONS}
        selected={['published', 'draft']}
        onChange={onChange}
        showChips
      />,
    )

    expect(screen.getByRole('button', { name: 'Statuses' })).toHaveTextContent('Statuses (2)')
    await user.click(within(listbox).getByRole('button', { name: /Clear/i }))
    expect(onChange).toHaveBeenLastCalledWith([])
  })
})

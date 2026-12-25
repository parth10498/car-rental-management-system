import { describe, expect, it, vi } from 'vitest'
import { act, render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PaginationControls } from '../components/PaginationControls'
import { useClientPagination } from '../hooks/useClientPagination'

describe('Admin PaginationControls & useClientPagination', () => {
  it('renders page numbers, prev/next buttons, and rows-per-page selector when alwaysShow is enabled', async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    const onPerPageChange = vi.fn()

    render(
      <PaginationControls
        meta={{
          current_page: 2,
          last_page: 4,
          per_page: 10,
          total: 35,
          from: 11,
          to: 20,
        }}
        onPageChange={onPageChange}
        onPerPageChange={onPerPageChange}
        alwaysShow
      />,
    )

    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '2' })).toHaveAttribute('aria-current', 'page')

    await user.click(screen.getByRole('button', { name: '3' }))
    expect(onPageChange).toHaveBeenCalledWith(3)

    await user.click(screen.getByRole('button', { name: /Next/i }))
    expect(onPageChange).toHaveBeenLastCalledWith(3)

    await user.selectOptions(screen.getByLabelText(/Rows per page/i), '25')
    expect(onPerPageChange).toHaveBeenCalledWith(25)
  })

  it('keeps rows-per-page bar visible on single-page admin tables when alwaysShow is true', () => {
    render(
      <PaginationControls
        meta={{
          current_page: 1,
          last_page: 1,
          per_page: 10,
          total: 6,
          from: 1,
          to: 6,
        }}
        onPageChange={vi.fn()}
        onPerPageChange={vi.fn()}
        alwaysShow
      />,
    )

    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument()
    expect(screen.getByLabelText(/Rows per page/i)).toHaveValue('10')
  })

  it('slices items, switches pages, and clamps out-of-range page in useClientPagination', () => {
    const items = Array.from({ length: 14 }, (_, idx) => ({ id: idx + 1 }))
    const { result, rerender } = renderHook(
      ({ list }) => useClientPagination(list, 5),
      { initialProps: { list: items } },
    )

    expect(result.current.pagedItems.map((i) => i.id)).toEqual([1, 2, 3, 4, 5])
    expect(result.current.meta.last_page).toBe(3)

    act(() => result.current.setPage(3))
    expect(result.current.pagedItems.map((i) => i.id)).toEqual([11, 12, 13, 14])

    // If list shrinks to 7 items, currentPage clamps safely to page 2
    rerender({ list: items.slice(0, 7) })
    expect(result.current.page).toBe(2)
    expect(result.current.pagedItems.map((i) => i.id)).toEqual([6, 7])

    // Changing perPage resets back to page 1
    act(() => result.current.setPerPage(10))
    expect(result.current.page).toBe(1)
    expect(result.current.pagedItems.map((i) => i.id)).toEqual([1, 2, 3, 4, 5, 6, 7])
  })
})

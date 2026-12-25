import { useMemo, useState } from 'react'
import type { PaginationMeta } from '../types/api'

export function useClientPagination<T>(items: T[], defaultPerPage = 10) {
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(defaultPerPage)

  const total = items.length
  const lastPage = Math.max(1, Math.ceil(total / perPage))
  const currentPage = Math.min(page, lastPage)

  const pagedItems = useMemo(() => {
    const startIdx = (currentPage - 1) * perPage
    return items.slice(startIdx, startIdx + perPage)
  }, [items, currentPage, perPage])

  const meta: PaginationMeta = useMemo(() => {
    const from = total === 0 ? null : (currentPage - 1) * perPage + 1
    const to = total === 0 ? null : Math.min(total, currentPage * perPage)
    return {
      current_page: currentPage,
      last_page: lastPage,
      per_page: perPage,
      total,
      from,
      to,
    }
  }, [currentPage, lastPage, perPage, total])

  const handlePerPageChange = (nextPerPage: number) => {
    setPerPage(nextPerPage)
    setPage(1)
  }

  return {
    pagedItems,
    meta,
    page: currentPage,
    perPage,
    setPage,
    setPerPage: handlePerPageChange,
  }
}

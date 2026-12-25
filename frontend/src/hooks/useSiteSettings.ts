import { useQuery } from '@tanstack/react-query'
import { fetchSiteSettings } from '../api/endpoints'
import { queryKeys } from '../api/queryKeys'

export function useSiteSettings() {
  return useQuery({
    queryKey: queryKeys.siteSettings,
    queryFn: fetchSiteSettings,
    staleTime: 5 * 60_000,
  })
}

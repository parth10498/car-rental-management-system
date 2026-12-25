import React, { createContext, useCallback, useContext, useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchCurrentUser, loginAdmin, logoutAdmin } from '../api/endpoints'
import { queryKeys } from '../api/queryKeys'
import { setUnauthorizedHandler } from '../api/client'
import type { User } from '../types/api'

interface AuthContextValue {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  hasPermission: (permission: string) => boolean
  login: (payload: { email: string; password: string; remember?: boolean }) => Promise<User>
  logout: () => Promise<void>
  refetchUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient()

  const { data, isLoading, refetch } = useQuery({
    queryKey: queryKeys.authMe,
    queryFn: async () => {
      try {
        return await fetchCurrentUser()
      } catch {
        return null
      }
    },
    retry: false,
    staleTime: 60_000,
  })

  const user = data ?? null

  useEffect(() => {
    setUnauthorizedHandler(() => {
      queryClient.setQueryData(queryKeys.authMe, null)
    })
  }, [queryClient])

  const login = useCallback(
    async (payload: { email: string; password: string; remember?: boolean }) => {
      const loggedIn = await loginAdmin(payload)
      queryClient.setQueryData(queryKeys.authMe, loggedIn)
      return loggedIn
    },
    [queryClient],
  )

  const logout = useCallback(async () => {
    try {
      await logoutAdmin()
    } finally {
      queryClient.setQueryData(queryKeys.authMe, null)
      queryClient.removeQueries({ queryKey: ['admin-'] })
    }
  }, [queryClient])

  const hasPermission = useCallback(
    (permission: string) => {
      if (!user) return false
      if (user.roles.includes('admin')) return true
      return user.permissions.includes(permission)
    },
    [user],
  )

  const refetchUser = useCallback(async () => {
    await refetch()
  }, [refetch])

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        hasPermission,
        login,
        logout,
        refetchUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}

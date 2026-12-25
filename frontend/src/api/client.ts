import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import type { ApiErrorPayload } from '../types/api'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1'
const CSRF_BASE_URL = import.meta.env.VITE_CSRF_BASE_URL || ''

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  withXSRFToken: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  headers: {
    Accept: 'application/json',
  },
})

let unauthorizedHandler: (() => void) | null = null

export function setUnauthorizedHandler(handler: () => void): void {
  unauthorizedHandler = handler
}

export async function ensureCsrfCookie(): Promise<void> {
  const csrfUrl = CSRF_BASE_URL ? `${CSRF_BASE_URL}/sanctum/csrf-cookie` : '/sanctum/csrf-cookie'
  await axios.get(csrfUrl, { withCredentials: true })
}

interface RetryableConfig extends InternalAxiosRequestConfig {
  _csrfRetried?: boolean
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorPayload>) => {
    const status = error.response?.status
    const config = error.config as RetryableConfig | undefined

    // 419 CSRF token mismatch: refresh CSRF cookie once and retry safe/idempotent requests
    if (status === 419 && config && !config._csrfRetried) {
      const method = (config.method || 'get').toLowerCase()
      const hasIdempotencyKey = Boolean(config.headers?.['Idempotency-Key'])
      if (['get', 'head', 'options'].includes(method) || hasIdempotencyKey || config.url?.includes('/auth/login')) {
        config._csrfRetried = true
        await ensureCsrfCookie()
        return apiClient.request(config)
      }
    }

    if (status === 401 && unauthorizedHandler) {
      unauthorizedHandler()
    }

    return Promise.reject(error)
  },
)

export function extractApiError(err: unknown): ApiErrorPayload {
  if (axios.isAxiosError<ApiErrorPayload>(err)) {
    const payload = err.response?.data
    if (payload && typeof payload === 'object') {
      return {
        message: payload.message || err.message || 'Request failed.',
        code: payload.code || `HTTP_${err.response?.status ?? 500}`,
        errors: payload.errors,
        data: payload.data,
      }
    }
    return {
      message: err.message || 'Network error occurred.',
      code: 'NETWORK_ERROR',
    }
  }

  return {
    message: err instanceof Error ? err.message : 'Unexpected error occurred.',
    code: 'UNKNOWN_ERROR',
  }
}

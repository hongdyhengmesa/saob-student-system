import axios from 'axios'

import { clearAuth, getToken } from '../utils/auth'

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:3000'
).replace(/\/$/, '')

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Attach the JWT to every outgoing request, and stop malformed numeric ids
// before they reach the API (a "NaN" id becomes a Postgres integer error).
api.interceptors.request.use((config) => {
  const url = config.url || ''

  if (/(^|\/)NaN($|\/|\?)/.test(url)) {
    const error = new Error('Invalid record id. Please reopen the form and try again.')
    error.code = 'INVALID_REQUEST'
    return Promise.reject(error)
  }

  if (config.data) {
    let body = config.data
    if (typeof body !== 'string') {
      try {
        body = JSON.stringify(body)
      } catch {
        body = ''
      }
    }
    if (/"NaN"|:NaN(?=[,}])/.test(body)) {
      const error = new Error('A numeric field is invalid. Please check the form and try again.')
      error.code = 'INVALID_REQUEST'
      return Promise.reject(error)
    }
  }

  const token = getToken()

  if (token) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

const AUTH_ENDPOINTS = ['/auth/login']

// Clear stale credentials and bounce to the login page when the token is
// rejected, unless the failure came from the login request itself.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const url = error.config?.url || ''
    const isLoginRequest = AUTH_ENDPOINTS.some((endpoint) =>
      url.includes(endpoint),
    )

    // An update may start while someone is already using the app. Swap the
    // whole UI to the maintenance screen instead of showing scattered errors.
    if (
      status === 503 &&
      error.response?.data?.code === 'MAINTENANCE_MODE' &&
      typeof window !== 'undefined'
    ) {
      window.dispatchEvent(
        new CustomEvent('educore:maintenance', {
          detail: { ...error.response.data, enabled: true },
        }),
      )
    }

    if (status === 401 && !isLoginRequest) {
      clearAuth()

      if (
        typeof window !== 'undefined' &&
        !window.location.pathname.startsWith('/login')
      ) {
        const redirect = encodeURIComponent(
          `${window.location.pathname}${window.location.search}`,
        )
        window.location.assign(`/login?redirect=${redirect}`)
      }
    }

    return Promise.reject(error)
  },
)

/**
 * Turn any axios/network failure into a message that can be shown to a user.
 */
export function getApiErrorMessage(
  error,
  fallback = 'Something went wrong. Please try again.',
) {
  const data = error?.response?.data
  const message = data?.message

  if (Array.isArray(message)) {
    return message.join(', ')
  }

  if (typeof message === 'string' && message.trim()) {
    return message
  }

  if (error?.code === 'INVALID_REQUEST') {
    return error.message
  }

  if (error?.code === 'ECONNABORTED') {
    return 'The request timed out. Please try again.'
  }

  if (!error?.response) {
    return 'Cannot reach the server. Check your connection and try again.'
  }

  if (error.response.status === 401) {
    return 'Your session has expired. Please sign in again.'
  }

  if (error.response.status === 403) {
    return 'You do not have permission to perform this action.'
  }

  if (error.response.status === 404) {
    return 'The requested resource was not found.'
  }

  if (error.response.status >= 500) {
    return 'The server ran into a problem. Please try again later.'
  }

  return fallback
}

export default api

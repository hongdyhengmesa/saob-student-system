import axios from 'axios'

import api, { API_BASE_URL } from './api'

// A separate client for the public status check: it must keep working even
// when the app's auth interceptor would otherwise redirect on 401/503.
const client = axios.create({
  baseURL: API_BASE_URL,
  timeout: 5000,
})

export async function getMaintenanceStatus() {
  const { data } = await client.get('/maintenance')
  return data
}

/** Admin-only runtime switch. Uses the shared client so the JWT is attached. */
export async function updateMaintenanceStatus(payload) {
  const { data } = await api.patch('/maintenance', payload)
  window.dispatchEvent(new CustomEvent('educore:maintenance', { detail: data }))
  return data
}

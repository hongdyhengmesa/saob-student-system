import api from './api'

// Per-user UI preferences (locale, sidebar, notification reads, etc.) are
// stored by the API in PostgreSQL, not in browser localStorage.
export const getPreferences = () =>
  api.get('/users/me/preferences').then((response) => response.data)

export const updatePreferences = (patch) =>
  api.put('/users/me/preferences', patch).then((response) => response.data)

const preferencesAPI = {
  getPreferences,
  updatePreferences,
}

export default preferencesAPI

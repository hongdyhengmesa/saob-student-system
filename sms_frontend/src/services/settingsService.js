import api from './api'

// Authenticated singleton settings (id 1) used by SettingsView.
export const getSettings = (id = 1) => {
  return api.get(`/settings/${id}`)
}

export const updateSettings = (data, id = 1) => {
  return api.patch(`/settings/${id}`, data)
}

// Public subset used by the landing and QR check-in pages.
export const getPublicInfo = () => {
  return api.get('/settings/public/info')
}

const settingsAPI = {
  getSettings,
  updateSettings,
  getPublicInfo,
}

export default settingsAPI

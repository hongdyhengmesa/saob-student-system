import api from './api'

export const login = (credentials) => api.post('/auth/login', credentials)

export const registerStudent = (data) => api.post('/auth/student-register', data)

export const getProfile = () => api.get('/auth/profile')

export const changePassword = (data) => api.post('/auth/change-password', data)

export const forgotPassword = (data) => api.post('/auth/forgot-password', data)

export const resetPassword = (data) => api.post('/auth/reset-password', data)

export default {
  login,
  registerStudent,
  getProfile,
  changePassword,
  forgotPassword,
  resetPassword,
}

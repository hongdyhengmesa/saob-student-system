import api from './api'
import { requireId } from '../utils/requestValidation'

export const getUsers = () => api.get('/users')

export const getUserById = (id) => api.get(`/users/${id}`)

export const createUser = (data) => api.post('/users', data)

export const updateUser = (id, data) =>
  api.patch(`/users/${requireId(id, 'User')}`, data)

export const removeUser = (id) => api.delete(`/users/${requireId(id, 'User')}`)

// Admin-only: resets every linked student account to a new password and
// returns the one-time credentials for export.
export const exportStudentCredentials = () =>
  api.post('/users/student-credentials')

// Admin-only: resets every teacher account password and returns the one-time
// credentials for export.
export const exportTeacherCredentials = () =>
  api.post('/users/teacher-credentials')

export default {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  removeUser,
  exportStudentCredentials,
  exportTeacherCredentials,
}

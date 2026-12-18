import api from './api'
import { requireId } from '../utils/requestValidation'

const API_URL = '/schedule'

export const getSchedule = (params = {}) => api.get(API_URL, { params })

export const getScheduleNow = () => api.get(`${API_URL}/now`)

export const getScheduleEntry = (id) =>
  api.get(`${API_URL}/${requireId(id, 'Schedule entry')}`)

export const createScheduleEntry = (data) => api.post(API_URL, data)

export const updateScheduleEntry = (id, data) =>
  api.patch(`${API_URL}/${requireId(id, 'Schedule entry')}`, data)

export const removeScheduleEntry = (id) =>
  api.delete(`${API_URL}/${requireId(id, 'Schedule entry')}`)

export default {
  getSchedule,
  getScheduleNow,
  getScheduleEntry,
  createScheduleEntry,
  updateScheduleEntry,
  removeScheduleEntry,
}

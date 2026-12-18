import api from './api'
import { requireId } from '../utils/requestValidation'

const API_URL = '/notifications'

export const getNotifications = (params = {}) => {
  return api.get(API_URL, { params })
}

export const getNotificationUnreadCount = () => {
  return api.get(`${API_URL}/unread-count`)
}

export const markNotificationRead = (id) => {
  return api.post(`${API_URL}/${requireId(id, 'Notification')}/read`)
}

export const markAllNotificationsRead = () => {
  return api.post(`${API_URL}/read-all`)
}

const notificationAPI = {
  getNotifications,
  getNotificationUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
}

export default notificationAPI

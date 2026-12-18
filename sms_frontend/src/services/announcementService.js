import api from './api'
import { requireId } from '../utils/requestValidation'

const API_URL = '/announcements'

// Public: published, currently-active announcements for the landing page.
export const getAnnouncements = () => {
  return api.get(API_URL)
}

// Authenticated in-app feed (audience-filtered, includes is_read).
export const getAnnouncementFeed = () => {
  return api.get(`${API_URL}/feed`)
}

export const getAnnouncementUnreadCount = () => {
  return api.get(`${API_URL}/unread-count`)
}

export const markAnnouncementRead = (id) => {
  return api.post(`${API_URL}/${requireId(id, 'Announcement')}/read`)
}

export const markAllAnnouncementsRead = () => {
  return api.post(`${API_URL}/read-all`)
}

// Admin management list (includes drafts, scheduled and expired items).
export const getAdminAnnouncements = () => {
  return api.get(`${API_URL}/admin`)
}

export const createAnnouncement = (data) => {
  return api.post(API_URL, data)
}

export const updateAnnouncement = (id, data) => {
  return api.patch(`${API_URL}/${requireId(id, 'Announcement')}`, data)
}

export const removeAnnouncement = (id) => {
  return api.delete(`${API_URL}/${requireId(id, 'Announcement')}`)
}

const announcementAPI = {
  getAnnouncements,
  getAnnouncementFeed,
  getAnnouncementUnreadCount,
  markAnnouncementRead,
  markAllAnnouncementsRead,
  getAdminAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  removeAnnouncement,
}

export default announcementAPI

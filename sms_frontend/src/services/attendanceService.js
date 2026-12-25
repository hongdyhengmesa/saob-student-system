// src/services/attendance.js
import api from './api'
import { requireId } from '../utils/requestValidation'

const API_URL = '/attendance'

// Get all attendance records
export const getAttendances = () => {
  return api.get(API_URL)
}

// Get attendance by ID
export const getAttendanceById = (id) => {
  return api.get(`${API_URL}/${id}`)
}

// Create new attendance record
export const createAttendance = (data) => {
  return api.post(API_URL, data)
}

// Update attendance record
export const updateAttendance = (id, data) => {
  return api.put(`${API_URL}/${requireId(id, 'Attendance record')}`, data)
}

// Delete attendance record
export const removeAttendance = (id) => {
  return api.delete(`${API_URL}/${requireId(id, 'Attendance record')}`)
}

// ============================================
// Student Specific Operations
// ============================================

// Get attendance by student ID
export const getAttendanceByStudent = (studentId) => {
  return api.get(`${API_URL}/student/${studentId}`)
}

// Get student attendance history with limit
export const getStudentHistory = (studentId, limit = 30) => {
  return api.get(`${API_URL}/student/${studentId}/history`, {
    params: { limit }
  })
}

// Mark attendance for a single student (create or update)
export const markAttendance = (
  studentId,
  status,
  checkInTime = null,
  date = null,
  subjectId = null,
) => {
  return api.post(`${API_URL}/mark/${studentId}`, {
    status,
    // A blank time input means "let the server capture the time".
    checkInTime: checkInTime ? String(checkInTime).trim() : null,
    date: date || null,
    subjectId: subjectId || null,
  })
}

// Let the server decide present vs late using the configured school rules.
export const markPresentWithLateDetection = (studentId, date = null) => {
  return markAttendance(studentId, 'auto', null, date)
}

// ============================================
// Attendance Policy (public)
// ============================================

// Server date/time, timezone, and the late/check-in window.
export const getPolicy = () => {
  return api.get(`${API_URL}/policy`)
}

// ============================================
// QR Check-in Operations (public endpoints)
// ============================================

// Submit a student check-in from a QR flow
export const checkIn = (payload) => {
  return api.post(`${API_URL}/check-in`, payload)
}

export const issueClassQr = (classId, subjectId) =>
  api.post(`${API_URL}/check-in/qr`, { classId, subjectId })

export const verifyClassQr = (payload) =>
  api.post(`${API_URL}/check-in/verify`, payload)

export const staffCheckIn = (payload) =>
  api.post(`${API_URL}/check-in/staff`, payload)

// ============================================
// Class Specific Operations
// ============================================

// Get attendance by class ID (with optional date and subject)
export const getAttendanceByClass = (classId, date = null, subjectId = null) => {
  const params = {}
  if (date) params.date = date
  if (subjectId) params.subjectId = subjectId
  return api.get(`${API_URL}/class/${classId}`, { params })
}

// Get today's attendance for a class
export const getTodayAttendance = (classId) => {
  return api.get(`${API_URL}/class/${classId}/today`)
}

// Bulk mark attendance for entire class and subject
export const bulkMarkAttendance = (
  classId,
  status,
  checkInTime = null,
  date = null,
  subjectId = null,
) => {
  return api.post(`${API_URL}/bulk/${classId}`, {
    status,
    checkInTime: checkInTime ? String(checkInTime).trim() : null,
    date: date || null,
    subjectId: subjectId || null,
  })
}

// Reset attendance for a class/subject on a specific date
export const resetClassAttendance = (classId, date = null, subjectId = null) => {
  return api.post(`${API_URL}/reset/${classId}`, { date, subjectId })
}

// ============================================
// Search Operations
// ============================================

// Search attendance by class, name, or student code
export const searchAttendance = (classId, query, date = null, subjectId = null) => {
  const params = { classId, query }
  if (date) params.date = date
  if (subjectId) params.subjectId = subjectId
  return api.get(`${API_URL}/search`, { params })
}

// ============================================
// Statistics Operations
// ============================================

// Get class statistics
export const getClassStats = (classId, date = null, subjectId = null) => {
  const params = {}
  if (date) params.date = date
  if (subjectId) params.subjectId = subjectId
  return api.get(`${API_URL}/stats/class/${classId}`, { params })
}

// Get global statistics (all classes)
export const getGlobalStats = (date = null, subjectId = null) => {
  const params = {}
  if (date) params.date = date
  if (subjectId) params.subjectId = subjectId
  return api.get(`${API_URL}/stats/global`, { params })
}

// ============================================
// Batch Operations
// ============================================

// Delete all attendance records for a date
export const deleteAttendanceByDate = (date) => {
  return api.delete(`${API_URL}/date/${date}`)
}

// ============================================
// Helper Functions
// ============================================

// Get current time formatted as HH:MM:SS AM/PM
export const getCurrentFormattedTime = () => {
  const now = new Date()
  let hours = now.getHours()
  const minutes = now.getMinutes().toString().padStart(2, '0')
  const seconds = now.getSeconds().toString().padStart(2, '0')
  const ampm = hours >= 12 ? 'PM' : 'AM'
  hours = hours % 12 || 12
  return `${hours}:${minutes}:${seconds} ${ampm}`
}

// Check if a HH:MM / HH:MM:SS / h:mm AM|PM time is past the late threshold.
// `lateAfter` is a 24h time such as "09:00" (the school setting).
export const isLateTime = (timeStr, lateAfter = '09:00') => {
  const toMinutes = (value) => {
    if (!value) return null

    const text = String(value).trim()
    const meridian = text.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]m)$/i)

    if (meridian) {
      let hours = parseInt(meridian[1], 10)
      const minutes = parseInt(meridian[2], 10)
      const suffix = meridian[4].toLowerCase()

      if (suffix === 'pm' && hours < 12) hours += 12
      if (suffix === 'am' && hours === 12) hours = 0

      if (hours > 23 || minutes > 59) return null
      return hours * 60 + minutes
    }

    const plain = text.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/)
    if (!plain) return null

    const hours = parseInt(plain[1], 10)
    const minutes = parseInt(plain[2], 10)

    if (hours > 23 || minutes > 59) return null
    return hours * 60 + minutes
  }

  const timeMinutes = toMinutes(timeStr)
  const thresholdMinutes = toMinutes(lateAfter)

  if (timeMinutes === null || thresholdMinutes === null) return false
  return timeMinutes > thresholdMinutes
}

// Format a date as YYYY-MM-DD using the local calendar day (not UTC, which
// can be the previous day in UTC+7 during the morning).
export const getTodayDate = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// "9:00 AM" style label. Handles 24h server values and legacy 12h values
// written by older clients, which used to be misread as AM.
export const formatTime12h = (value) => {
  if (!value) return ''
  const text = String(value).trim()

  const meridiem = text.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]m)$/i)
  if (meridiem) {
    const hours = parseInt(meridiem[1], 10)
    if (hours < 1 || hours > 12) return text
    return `${hours}:${meridiem[2]} ${meridiem[4].toUpperCase()}`
  }

  const plain = text.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/)
  if (!plain) return text

  let hours = parseInt(plain[1], 10)
  if (hours > 23) return text
  const suffix = hours >= 12 ? 'PM' : 'AM'
  hours = hours % 12 || 12
  return `${hours}:${plain[2]} ${suffix}`
}

// Format display date
export const formatDisplayDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

// ============================================
// Default export for convenience
// ============================================

const attendanceAPI = {
  // Basic CRUD
  getAttendances,
  getAttendanceById,
  createAttendance,
  updateAttendance,
  removeAttendance,
  
  // Student specific
  getAttendanceByStudent,
  getStudentHistory,
  markAttendance,
  markPresentWithLateDetection,

  // Policy
  getPolicy,

  // QR check-in
  checkIn,
  verifyClassQr,
  staffCheckIn,
  
  // Class specific
  getAttendanceByClass,
  getTodayAttendance,
  bulkMarkAttendance,
  resetClassAttendance,
  
  // Search
  searchAttendance,
  
  // Statistics
  getClassStats,
  getGlobalStats,
  
  // Batch operations
  deleteAttendanceByDate,
  
  // Helpers
  getCurrentFormattedTime,
  isLateTime,
  getTodayDate,
  formatTime12h,
  formatDisplayDate
}

export default attendanceAPI
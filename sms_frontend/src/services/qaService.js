import api from './api'
import { requireId } from '../utils/requestValidation'

const API_URL = '/qa'

export const getQuestions = (params = {}) =>
  api.get(`${API_URL}/questions`, { params })

export const getQuestion = (id) =>
  api.get(`${API_URL}/questions/${requireId(id, 'Question')}`)

export const createQuestion = (data) =>
  api.post(`${API_URL}/questions`, data)

export const removeQuestion = (id) =>
  api.delete(`${API_URL}/questions/${requireId(id, 'Question')}`)

export const createAnswer = (questionId, data) =>
  api.post(
    `${API_URL}/questions/${requireId(questionId, 'Question')}/answers`,
    data,
  )

export const acceptAnswer = (id) =>
  api.post(`${API_URL}/answers/${requireId(id, 'Answer')}/accept`)

export const removeAnswer = (id) =>
  api.delete(`${API_URL}/answers/${requireId(id, 'Answer')}`)

export const voteQuestion = (id) =>
  api.post(`${API_URL}/questions/${requireId(id, 'Question')}/vote`)

export const voteAnswer = (id) =>
  api.post(`${API_URL}/answers/${requireId(id, 'Answer')}/vote`)

export const verifyAnswer = (id, verified) =>
  api.patch(`${API_URL}/answers/${requireId(id, 'Answer')}/verification`, {
    verified,
  })

export const createReport = (data) => api.post(`${API_URL}/reports`, data)

export const getReports = (params = {}) =>
  api.get(`${API_URL}/moderation/reports`, { params })

export const resolveReport = (id, data) =>
  api.patch(`${API_URL}/moderation/reports/${requireId(id, 'Report')}`, data)

export const moderateQuestion = (id, data) =>
  api.patch(
    `${API_URL}/questions/${requireId(id, 'Question')}/moderation`,
    data,
  )

export const moderateAnswer = (id, data) =>
  api.patch(`${API_URL}/answers/${requireId(id, 'Answer')}/moderation`, data)

export const getSubjects = () => api.get(`${API_URL}/subjects`)

export const getNotifications = () => api.get(`${API_URL}/notifications`)

export const markNotificationsRead = () =>
  api.post(`${API_URL}/notifications/read`)

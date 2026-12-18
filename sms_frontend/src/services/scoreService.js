import api from './api'
import { requireId } from '../utils/requestValidation'

export const getScores = (params) => api.get('/scores', { params })

export const getScoreRoster = (params) =>
  api.get('/scores/roster', { params })

export const getMyScores = (params) =>
  api.get('/scores/me', { params })

export const createScore = (data) => api.post('/scores', data)

export const updateScore = (id, data) =>
  api.patch(`/scores/${requireId(id, 'Score')}`, data)

export const removeScore = (id) => api.delete(`/scores/${requireId(id, 'Score')}`)

export default {
  getScores,
  getScoreRoster,
  getMyScores,
  createScore,
  updateScore,
  removeScore,
}

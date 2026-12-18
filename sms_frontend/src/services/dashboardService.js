import api from './api'

export const getScores = () => api.get('/scores')

export default {
  getScores,
}

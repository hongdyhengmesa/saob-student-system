import api from './api'
import { requireId } from '../utils/requestValidation'

const normalizeClass = (classItem) => ({
  ...classItem,
  id: Number(classItem.id),
  grade_level: Number(classItem.grade_level),
  students: Number(classItem.students) || 0,
  capacity: Number(classItem.capacity) || 40,
  gpa: Number(classItem.gpa) || 0,
})

const normalizeClassPayload = (data) => ({
  ...data,
  grade_level:
    data.grade_level === null || data.grade_level === undefined
      ? data.grade_level
      : String(data.grade_level),
  students: Number(data.students) || 0,
  capacity: Number(data.capacity) || 40,
  gpa: Number(data.gpa) || 0,
})

export const getClasses = async () => {
  const response = await api.get('/classes')

  if (Array.isArray(response.data)) {
    response.data = response.data.map(normalizeClass)
  }

  return response
}

export const createClass = (data) => {
  return api.post('/classes', normalizeClassPayload(data))
}

export const updateClass = (id, data) => {
  return api.patch(`/classes/${requireId(id, 'Class')}`, normalizeClassPayload(data))
}

export const removeClass = (id) => api.delete(`/classes/${requireId(id, 'Class')}`)

export const deleteClass = removeClass

export default {
  getClasses,
  createClass,
  updateClass,
  removeClass,
  deleteClass,
}

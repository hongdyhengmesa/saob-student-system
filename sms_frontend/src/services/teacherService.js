import api from './api'
import { requireId } from '../utils/requestValidation'

const normalizeTeacher = (teacher) => ({
  ...teacher,
  id: Number(teacher.id),
  // One representation for "no photo".
  photo_url: teacher.photo_url || null,
})

const normalizeResponse = (response) => {
  if (Array.isArray(response.data)) {
    response.data = response.data.map(normalizeTeacher)
  } else if (Array.isArray(response.data?.data)) {
    response.data.data = response.data.data.map(normalizeTeacher)
  }
  return response
}

export const getTeachers = async (params = {}) =>
  normalizeResponse(await api.get('/teachers', { params }))

export const getTeacher = async (id) => {
  const response = await api.get(`/teachers/${id}`)
  response.data = normalizeTeacher(response.data)
  return response
}

export const createTeacher = (data) => {
  const payload = { ...data }

  if (typeof data.photo_url === 'string' && data.photo_url) {
    payload.photo_url = data.photo_url
  } else {
    delete payload.photo_url
  }

  return api.post('/teachers', payload)
}

export const updateTeacher = (id, data) => {
  const payload = { ...data }

  // Omit when untouched; send null to remove the photo.
  if (data.photo_url === undefined) {
    delete payload.photo_url
  } else {
    payload.photo_url = data.photo_url || null
  }

  return api.put(`/teachers/${requireId(id, 'Teacher')}`, payload)
}

export const removeTeacher = (id) =>
  api.delete(`/teachers/${requireId(id, 'Teacher')}`)

export default {
  getTeachers,
  getTeacher,
  createTeacher,
  updateTeacher,
  removeTeacher,
}

import api from './api'
import { requireId } from '../utils/requestValidation'

// A missing GPA means "not graded yet" — keep it null instead of turning it
// into 0, otherwise new students look like they failed.
const normalizeGpa = (value) => {
  if (value === null || value === undefined || value === '') return null

  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

const normalizeStudent = (student) => ({
  ...student,
  id: Number(student.id),
  class_id: Number(student.class_id),
  gpa: normalizeGpa(student.gpa),
  // An empty string is just "no photo" — keep a single null representation.
  photo_url: student.photo_url || null,
})

export const getStudents = async (params = {}) => {
  const response = await api.get('/students', { params })

  // The API returns a bare array unless pagination params are supplied.
  if (Array.isArray(response.data)) {
    response.data = response.data.map(normalizeStudent)
  } else if (Array.isArray(response.data?.data)) {
    response.data.data = response.data.data.map(normalizeStudent)
  }

  return response
}

export const getStudent = async (id) => {
  const response = await api.get(`/students/${id}`)
  response.data = normalizeStudent(response.data)
  return response
}

export const getStudentsByClass = (classId) =>
  getStudents({ class_id: Number(classId) })

export const createStudent = (data) => {
  const payload = {
    first_name: String(data.first_name || ''),
    last_name: String(data.last_name || ''),
    student_code: String(data.student_code || `STU${Date.now()}`),
    gender: String(data.gender || 'Male'),
    email: String(data.email || `student${Date.now()}@school.com`),
    phone: String(data.phone || '000000000'),
    address: String(data.address || 'School'),
    class_id: Number(data.class_id),
    status: String(data.status || 'Active'),
  }

  // Omit GPA for new students so the API stores NULL, not 0.
  const gpa = normalizeGpa(data.gpa)
  if (gpa !== null) payload.gpa = gpa

  if (typeof data.photo_url === 'string' && data.photo_url) {
    payload.photo_url = data.photo_url
  }

  return api.post('/students', payload)
}

export const updateStudent = (id, data) => {
  const payload = {
    ...data,
    class_id: Number(data.class_id),
    // Sending null clears the GPA when a form leaves it blank.
    gpa: normalizeGpa(data.gpa),
  }

  // Omit the field when the photo was not touched; send null to remove it.
  if (data.photo_url === undefined) {
    delete payload.photo_url
  } else {
    payload.photo_url = data.photo_url || null
  }

  return api.put(`/students/${requireId(id, 'Student')}`, payload)
}

export const removeStudent = (id) =>
  api.delete(`/students/${requireId(id, 'Student')}`)

export default {
  getStudents,
  getStudent,
  getStudentsByClass,
  createStudent,
  updateStudent,
  removeStudent,
}

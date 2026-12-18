import api from './api'
import { requireId } from '../utils/requestValidation'

/** Classes with the number of active students available for a spin. */
export const getSpinClasses = async () => {
  const { data } = await api.get('/student-spin/classes')
  return Array.isArray(data) ? data : []
}

/** The exact student pool shown on the wheel for one class. */
export const getSpinStudents = async (classId) => {
  const { data } = await api.get('/student-spin/students', {
    params: { class_id: requireId(classId, 'Class') },
  })
  return Array.isArray(data) ? data : []
}

/** Server-side random draw; excludeId avoids repeating the last result. */
export const spinStudent = async (classId, excludeId = null) => {
  const params = { class_id: requireId(classId, 'Class') }
  if (excludeId !== null && excludeId !== undefined) {
    params.exclude_id = requireId(excludeId, 'Student')
  }

  const { data } = await api.get('/student-spin/pick', { params })
  return data
}

export default {
  getSpinClasses,
  getSpinStudents,
  spinStudent,
}

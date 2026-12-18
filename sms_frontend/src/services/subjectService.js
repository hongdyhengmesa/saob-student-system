import api from './api'
import { requireId } from '../utils/requestValidation'

export const getSubjects = () => api.get('/subjects')

export const createSubject = (data) => api.post('/subjects', data)

/** Creates the same subject for several grades in one request. */
export const bulkCreateSubjects = (data) => api.post('/subjects/bulk', data)

/** Assigns one teacher to the selected grade variants of a subject. */
export const assignTeacherToSubjects = (subjectIds, teacher) =>
  api.patch('/subjects/assign-teacher', {
    subject_ids: subjectIds,
    teacher,
  })

export const updateSubject = (id, data) =>
  api.patch(`/subjects/${requireId(id, 'Subject')}`, data)

export const removeSubject = (id) =>
  api.delete(`/subjects/${requireId(id, 'Subject')}`)

export default {
  getSubjects,
  createSubject,
  bulkCreateSubjects,
  assignTeacherToSubjects,
  updateSubject,
  removeSubject,
}

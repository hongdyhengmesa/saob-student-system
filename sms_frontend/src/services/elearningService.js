import api from './api'
import { requireId } from '../utils/requestValidation'

const COURSES_URL = '/courses'
const LESSONS_URL = '/lessons'
const QUESTIONS_URL = '/questions'
const ASSESSMENTS_URL = '/assessments'
const ATTEMPTS_URL = '/attempts'

export const getCourses = (params = {}) => api.get(COURSES_URL, { params })

export const getMyCourses = () => api.get(`${COURSES_URL}/me`)

export const getCourse = (id) =>
  api.get(`${COURSES_URL}/${requireId(id, 'Course')}`)

export const createCourse = (data) => api.post(COURSES_URL, data)

export const updateCourse = (id, data) =>
  api.patch(`${COURSES_URL}/${requireId(id, 'Course')}`, data)

export const removeCourse = (id) =>
  api.delete(`${COURSES_URL}/${requireId(id, 'Course')}`)

export const getLessons = (courseId) =>
  api.get(`${COURSES_URL}/${requireId(courseId, 'Course')}/lessons`)

export const createLesson = (courseId, data) =>
  api.post(`${COURSES_URL}/${requireId(courseId, 'Course')}/lessons`, data)

export const updateLesson = (id, data) =>
  api.patch(`${LESSONS_URL}/${requireId(id, 'Lesson')}`, data)

export const removeLesson = (id) =>
  api.delete(`${LESSONS_URL}/${requireId(id, 'Lesson')}`)

export const getEnrollments = (courseId) =>
  api.get(`${COURSES_URL}/${requireId(courseId, 'Course')}/enrollments`)

export const enrollStudents = (courseId, studentIds) =>
  api.post(
    `${COURSES_URL}/${requireId(courseId, 'Course')}/enrollments`,
    { student_ids: studentIds },
  )

/** Student self-enrollment in a published course for their own class. */
export const selfEnrollCourse = (courseId) =>
  api.post(`${COURSES_URL}/${requireId(courseId, 'Course')}/enroll`)

export const getCourseProgress = (courseId) =>
  api.get(`${COURSES_URL}/${requireId(courseId, 'Course')}/progress`)

export const updateLessonProgress = (lessonId, data) =>
  api.put(`${LESSONS_URL}/${requireId(lessonId, 'Lesson')}/progress`, data)

/** Uploads stay multipart; axios sets the boundary from FormData. */
export const uploadVideo = (file) => {
  const body = new FormData()
  body.append('file', file)
  // Let the browser set the multipart boundary instead of the axios default.
  return api.post('/media/videos', body, {
    headers: { 'Content-Type': undefined },
  })
}

export const uploadDocument = (file) => {
  const body = new FormData()
  body.append('file', file)
  return api.post('/media/documents', body, {
    headers: { 'Content-Type': undefined },
  })
}

export const uploadSubmissionFile = (file) => {
  const body = new FormData()
  body.append('file', file)
  return api.post('/media/submissions', body, {
    headers: { 'Content-Type': undefined },
  })
}

export const getQuestions = (courseId) =>
  api.get(QUESTIONS_URL, { params: { courseId: requireId(courseId, 'Course') } })

export const createQuestion = (data) => api.post(QUESTIONS_URL, data)

export const updateQuestion = (id, data) =>
  api.patch(`${QUESTIONS_URL}/${requireId(id, 'Question')}`, data)

export const removeQuestion = (id) =>
  api.delete(`${QUESTIONS_URL}/${requireId(id, 'Question')}`)

export const getAssessments = (courseId) =>
  api.get(`${COURSES_URL}/${requireId(courseId, 'Course')}/assessments`)

export const getAssessment = (id) =>
  api.get(`${ASSESSMENTS_URL}/${requireId(id, 'Assessment')}`)

export const createAssessment = (data) => api.post(ASSESSMENTS_URL, data)

export const updateAssessment = (id, data) =>
  api.patch(`${ASSESSMENTS_URL}/${requireId(id, 'Assessment')}`, data)

export const removeAssessment = (id) =>
  api.delete(`${ASSESSMENTS_URL}/${requireId(id, 'Assessment')}`)

export const getAssessmentAssignments = (id) =>
  api.get(`${ASSESSMENTS_URL}/${requireId(id, 'Assessment')}/assignments`)

export const setAssessmentAssignments = (id, payload) =>
  api.put(
    `${ASSESSMENTS_URL}/${requireId(id, 'Assessment')}/assignments`,
    Array.isArray(payload) ? { course_ids: payload } : payload,
  )

export const attachQuestions = (id, questionIds) =>
  api.post(`${ASSESSMENTS_URL}/${requireId(id, 'Assessment')}/questions`, {
    question_ids: questionIds,
  })

export const detachQuestion = (assessmentId, questionId) =>
  api.delete(
    `${ASSESSMENTS_URL}/${requireId(assessmentId, 'Assessment')}/questions/${requireId(questionId, 'Question')}`,
  )

export const startAttempt = (assessmentId) =>
  api.post(
    `${ASSESSMENTS_URL}/${requireId(assessmentId, 'Assessment')}/attempts`,
  )

export const saveAnswers = (attemptId, answers) =>
  api.put(`${ATTEMPTS_URL}/${requireId(attemptId, 'Attempt')}/answers`, {
    answers,
  })

export const saveAttemptSubmission = (attemptId, data) =>
  api.put(`${ATTEMPTS_URL}/${requireId(attemptId, 'Attempt')}/submission`, data)

export const submitAttempt = (attemptId) =>
  api.post(`${ATTEMPTS_URL}/${requireId(attemptId, 'Attempt')}/submit`)

export const finalizeAttempt = (attemptId) =>
  api.post(`${ATTEMPTS_URL}/${requireId(attemptId, 'Attempt')}/finalize`)

export const getAttempt = (attemptId) =>
  api.get(`${ATTEMPTS_URL}/${requireId(attemptId, 'Attempt')}`)

export const gradeAttemptAnswer = (attemptId, questionId, points) =>
  api.patch(
    `${ATTEMPTS_URL}/${requireId(attemptId, 'Attempt')}/answers/${requireId(questionId, 'Question')}/grade`,
    { points },
  )

export const getAttempts = (assessmentId) =>
  api.get(`${ASSESSMENTS_URL}/${requireId(assessmentId, 'Assessment')}/attempts`)

export const getAssessmentOverview = () => api.get(`${ASSESSMENTS_URL}-overview`)

export default {
  getCourses,
  getMyCourses,
  getCourse,
  createCourse,
  updateCourse,
  removeCourse,
  getLessons,
  createLesson,
  updateLesson,
  removeLesson,
  getEnrollments,
  enrollStudents,
  selfEnrollCourse,
  getCourseProgress,
  updateLessonProgress,
  uploadVideo,
  uploadDocument,
  uploadSubmissionFile,
  getQuestions,
  createQuestion,
  updateQuestion,
  removeQuestion,
  getAssessments,
  getAssessment,
  createAssessment,
  updateAssessment,
  removeAssessment,
  getAssessmentAssignments,
  setAssessmentAssignments,
  attachQuestions,
  detachQuestion,
  startAttempt,
  saveAnswers,
  saveAttemptSubmission,
  submitAttempt,
  finalizeAttempt,
  getAttempt,
  gradeAttemptAnswer,
  getAttempts,
  getAssessmentOverview,
}

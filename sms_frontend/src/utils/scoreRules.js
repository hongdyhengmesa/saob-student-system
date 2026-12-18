/**
 * Full-mark rules for monthly scores.
 *
 * Grades 7, 8 and 9: Math and Khmer are out of 100. Grade 9: Biology,
 * Geography, History and Chemistry are out of 35. Every other subject/grade is
 * out of 50 (other grades: 400 full marks total; grades 7-8: 450; grade 9: 440).
 *
 * Keep in sync with sms_backend/src/scores/score-rules.ts.
 */

export const SCORE_SUBJECTS = [
  { key: 'math', label: 'Mathematics', short: 'Math' },
  { key: 'khmer', label: 'Khmer', short: 'Khmer' },
  { key: 'physics', label: 'Physics', short: 'Phys' },
  { key: 'chemistry', label: 'Chemistry', short: 'Chem' },
  { key: 'biology', label: 'Biology', short: 'Bio' },
  { key: 'geography', label: 'Geography', short: 'Geo' },
  { key: 'history', label: 'History', short: 'Hist' },
  { key: 'english', label: 'English', short: 'Eng' },
]

const STANDARD_FULL_MARK = 50
const HUNDRED_FULL_MARK = 100
const GRADE_9_REDUCED_FULL_MARK = 35
const HUNDRED_POINT_GRADES = new Set([7, 8, 9])
const HUNDRED_POINT_SUBJECTS = new Set(['math', 'khmer'])
const GRADE_9_REDUCED_SUBJECTS = new Set([
  'biology',
  'geography',
  'history',
  'chemistry',
])

/** Accepts "7A", "Grade 7B", 7 or "8" and returns the numeric grade. */
export const gradeNumber = (value) => {
  const match = String(value ?? '').match(/\d+/)
  return match ? Number(match[0]) : null
}

export const subjectMaxScore = (subjectKey, className) => {
  const key = String(subjectKey ?? '').trim().toLowerCase()
  const grade = gradeNumber(className)

  if (grade !== null && HUNDRED_POINT_GRADES.has(grade) && HUNDRED_POINT_SUBJECTS.has(key)) {
    return HUNDRED_FULL_MARK
  }

  if (grade === 9 && GRADE_9_REDUCED_SUBJECTS.has(key)) {
    return GRADE_9_REDUCED_FULL_MARK
  }

  return STANDARD_FULL_MARK
}

export const totalMaxScore = (className) =>
  SCORE_SUBJECTS.reduce(
    (sum, subject) => sum + subjectMaxScore(subject.key, className),
    0,
  )

export const subjectsForClass = (className) =>
  SCORE_SUBJECTS.map((subject) => ({
    ...subject,
    max: subjectMaxScore(subject.key, className),
  }))

const SUBJECT_NAME_PATTERNS = [
  ['khmer', /khmer|ខ្មែរ|khm/i],
  ['math', /math|គណិត|mth/i],
  ['physics', /physics|រូប|phy/i],
  ['chemistry', /chem|គីមី/i],
  ['biology', /bio|ជីវ/i],
  ['geography', /geo|ភូមិ/i],
  ['history', /hist|ប្រវត្តិ/i],
  ['english', /english|អង់គ្លេស|eng/i],
]

/** Maps a catalogue subject (name/code) to the monthly score column it feeds. */
export const scoreKeyForSubject = (subject = {}) => {
  const value = `${subject.name || ''} ${subject.code || ''}`
  const match = SUBJECT_NAME_PATTERNS.find(([, pattern]) => pattern.test(value))
  return match ? match[0] : null
}

/** Full score shown on a catalogue subject card, based on its grade level. */
export const subjectFullScore = (subject = {}) =>
  subjectMaxScore(scoreKeyForSubject(subject), subject.grade_level)

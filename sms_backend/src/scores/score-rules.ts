/**
 * Full-mark rules for monthly scores.
 *
 * Grades 7, 8 and 9: Math and Khmer are out of 100. Grade 9: Biology,
 * Geography, History and Chemistry are out of 35. Every other subject/grade is
 * out of 50 (other grades: 400 full marks total; grades 7-8: 450; grade 9: 440).
 *
 * This is the single source of truth for validation and result calculation on
 * the backend. The frontend keeps the same rule in
 * sms_frontend/src/utils/scoreRules.js.
 */

export const SCORE_SUBJECT_KEYS = [
  'math',
  'khmer',
  'physics',
  'chemistry',
  'biology',
  'geography',
  'history',
  'english',
] as const

export type ScoreSubjectKey = (typeof SCORE_SUBJECT_KEYS)[number]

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
export function gradeNumber(value?: string | number | null): number | null {
  const match = String(value ?? '').match(/\d+/)
  return match ? Number(match[0]) : null
}

export function subjectMaxScore(
  subject: ScoreSubjectKey | string,
  className?: string | null,
): number {
  const key = String(subject ?? '').trim().toLowerCase()
  const grade = gradeNumber(className)

  if (grade !== null && HUNDRED_POINT_GRADES.has(grade) && HUNDRED_POINT_SUBJECTS.has(key)) {
    return HUNDRED_FULL_MARK
  }

  if (grade === 9 && GRADE_9_REDUCED_SUBJECTS.has(key)) {
    return GRADE_9_REDUCED_FULL_MARK
  }

  return STANDARD_FULL_MARK
}

export function totalMaxScore(className?: string | null): number {
  return SCORE_SUBJECT_KEYS.reduce(
    (sum, key) => sum + subjectMaxScore(key, className),
    0,
  )
}

/** Returns one readable error per subject that is outside its full mark. */
export function validateSubjectMarks(
  values: Record<string, number | undefined>,
  className?: string | null,
): string[] {
  const errors: string[] = []

  for (const key of SCORE_SUBJECT_KEYS) {
    const value = Number(values[key] ?? 0)
    const max = subjectMaxScore(key, className)

    if (!Number.isFinite(value) || value < 0 || value > max) {
      errors.push(`${key} must be between 0 and ${max}`)
    }
  }

  return errors
}

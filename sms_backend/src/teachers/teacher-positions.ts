/**
 * Positions stored on a teacher profile. Only a classroom teacher teaches
 * subjects; school leadership positions have no subjects assigned.
 */
export const TEACHER_POSITIONS = [
  'teacher',
  'head_school',
  'assistant_school',
  'after_head_school',
] as const

export type TeacherPosition = (typeof TEACHER_POSITIONS)[number]

export const isTeachingPosition = (position?: string | null): boolean =>
  position === 'teacher' || position === undefined || position === null

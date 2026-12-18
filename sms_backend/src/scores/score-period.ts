export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

/**
 * Semester 1 covers January - June and Semester 2 covers July - December.
 */
export const SEMESTER_MONTHS: Record<1 | 2, number[]> = {
  1: [1, 2, 3, 4, 5, 6],
  2: [7, 8, 9, 10, 11, 12],
}

export function getSemesterForMonth(month: number): 1 | 2 {
  return month <= 6 ? 1 : 2
}

export function getMonthName(month: number): string {
  return MONTH_NAMES[month - 1] ?? ''
}

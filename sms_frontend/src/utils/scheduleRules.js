/**
 * Cambodian secondary-school timetable constants.
 *
 * School runs Monday to Saturday with two sessions:
 *   Morning  07:00 - 11:00 (four one-hour periods)
 *   Afternoon 14:00 - 17:00 (three one-hour periods)
 *
 * Keep in sync with sms_backend/src/schedule/schedule.constants.ts.
 */

export const SCHOOL_TIMEZONE = 'Asia/Phnom_Penh'

export const SCHOOL_DAYS = [
  { id: 1, label: 'Monday', short: 'Mon' },
  { id: 2, label: 'Tuesday', short: 'Tue' },
  { id: 3, label: 'Wednesday', short: 'Wed' },
  { id: 4, label: 'Thursday', short: 'Thu' },
  { id: 5, label: 'Friday', short: 'Fri' },
  { id: 6, label: 'Saturday', short: 'Sat' },
]

export const SCHOOL_PERIODS = [
  { id: 1, label: '7:00 – 8:00', session: 'morning', start: '07:00', end: '08:00' },
  { id: 2, label: '8:00 – 9:00', session: 'morning', start: '08:00', end: '09:00' },
  { id: 3, label: '9:00 – 10:00', session: 'morning', start: '09:00', end: '10:00' },
  { id: 4, label: '10:00 – 11:00', session: 'morning', start: '10:00', end: '11:00' },
  { id: 5, label: '2:00 – 3:00 PM', session: 'afternoon', start: '14:00', end: '15:00' },
  { id: 6, label: '3:00 – 4:00 PM', session: 'afternoon', start: '15:00', end: '16:00' },
  { id: 7, label: '4:00 – 5:00 PM', session: 'afternoon', start: '16:00', end: '17:00' },
]

const WEEKDAY_IDS = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 0,
}

export const dayById = (id) =>
  SCHOOL_DAYS.find((day) => day.id === Number(id)) || null

export const periodById = (id) =>
  SCHOOL_PERIODS.find((period) => period.id === Number(id)) || null

export const minutesOf = (time) => {
  const [hours, minutes] = String(time || '').split(':').map(Number)
  return hours * 60 + minutes
}

export function schoolTimeParts(now = new Date(), timeZone = SCHOOL_TIMEZONE) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now)

  const value = (type) => parts.find((part) => part.type === type)?.value || ''

  return {
    weekday: WEEKDAY_IDS[value('weekday')] ?? 0,
    minutes: Number(value('hour')) * 60 + Number(value('minute')),
  }
}

export function schoolClock(now = new Date(), timeZone = SCHOOL_TIMEZONE) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now)

  const value = (type) => parts.find((part) => part.type === type)?.value || ''

  return {
    date: `${value('year')}-${value('month')}-${value('day')}`,
    time: `${value('hour')}:${value('minute')}`,
  }
}

export function currentSlot(now = new Date(), timeZone = SCHOOL_TIMEZONE) {
  const { weekday, minutes } = schoolTimeParts(now, timeZone)
  if (weekday === 0) return null

  const period = SCHOOL_PERIODS.find(
    (item) => minutes >= minutesOf(item.start) && minutes < minutesOf(item.end),
  )
  return period ? { weekday, periodId: period.id } : null
}

export function nextSlot(now = new Date(), timeZone = SCHOOL_TIMEZONE) {
  const { weekday, minutes } = schoolTimeParts(now, timeZone)
  const laterToday = SCHOOL_PERIODS.find(
    (period) => minutesOf(period.start) > minutes,
  )

  if (weekday !== 0 && laterToday) {
    return { weekday, periodId: laterToday.id }
  }

  return {
    weekday: weekday >= 6 ? 1 : weekday + 1,
    periodId: SCHOOL_PERIODS[0].id,
  }
}

/** Short label for a timetable cell. */
export const slotLabel = (weekday, periodId) => {
  const day = dayById(weekday)
  const period = periodById(periodId)
  return `${day?.short || '—'} · ${period?.label || '—'}`
}

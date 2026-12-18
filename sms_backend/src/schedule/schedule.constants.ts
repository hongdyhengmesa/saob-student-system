/**
 * Cambodian secondary-school timetable constants.
 *
 * School runs Monday to Saturday with two sessions:
 *   Morning  07:00 - 11:00 (four one-hour periods)
 *   Afternoon 14:00 - 17:00 (three one-hour periods)
 *
 * The frontend keeps the same constants in
 * sms_frontend/src/utils/scheduleRules.js.
 */

export const SCHOOL_TIMEZONE = 'Asia/Phnom_Penh';

export type SchoolSession = 'morning' | 'afternoon';

export interface SchoolDay {
  id: number;
  label: string;
  short: string;
}

export interface SchoolPeriod {
  id: number;
  label: string;
  session: SchoolSession;
  start: string;
  end: string;
}

export interface SchoolSlot {
  weekday: number;
  periodId: number;
}

export const SCHOOL_DAYS: SchoolDay[] = [
  { id: 1, label: 'Monday', short: 'Mon' },
  { id: 2, label: 'Tuesday', short: 'Tue' },
  { id: 3, label: 'Wednesday', short: 'Wed' },
  { id: 4, label: 'Thursday', short: 'Thu' },
  { id: 5, label: 'Friday', short: 'Fri' },
  { id: 6, label: 'Saturday', short: 'Sat' },
];

export const SCHOOL_PERIODS: SchoolPeriod[] = [
  {
    id: 1,
    label: '7:00 – 8:00',
    session: 'morning',
    start: '07:00',
    end: '08:00',
  },
  {
    id: 2,
    label: '8:00 – 9:00',
    session: 'morning',
    start: '08:00',
    end: '09:00',
  },
  {
    id: 3,
    label: '9:00 – 10:00',
    session: 'morning',
    start: '09:00',
    end: '10:00',
  },
  {
    id: 4,
    label: '10:00 – 11:00',
    session: 'morning',
    start: '10:00',
    end: '11:00',
  },
  {
    id: 5,
    label: '2:00 – 3:00 PM',
    session: 'afternoon',
    start: '14:00',
    end: '15:00',
  },
  {
    id: 6,
    label: '3:00 – 4:00 PM',
    session: 'afternoon',
    start: '15:00',
    end: '16:00',
  },
  {
    id: 7,
    label: '4:00 – 5:00 PM',
    session: 'afternoon',
    start: '16:00',
    end: '17:00',
  },
];

const WEEKDAY_IDS: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 0,
};

export const dayById = (id?: number | string | null): SchoolDay | null =>
  SCHOOL_DAYS.find((day) => day.id === Number(id)) || null;

export const periodById = (id?: number | string | null): SchoolPeriod | null =>
  SCHOOL_PERIODS.find((period) => period.id === Number(id)) || null;

export const minutesOf = (time: string): number => {
  const [hours, minutes] = String(time).split(':').map(Number);
  return hours * 60 + minutes;
};

/** Wall-clock values in the school's timezone, not the server's timezone. */
export function schoolTimeParts(
  now: Date = new Date(),
  timeZone: string = SCHOOL_TIMEZONE,
): { weekday: number; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);

  const partValue = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value || '';

  return {
    weekday: WEEKDAY_IDS[partValue('weekday')] ?? 0,
    minutes: Number(partValue('hour')) * 60 + Number(partValue('minute')),
  };
}

/** School-local date/time strings for display and attendance linking. */
export function schoolClock(
  now: Date = new Date(),
  timeZone: string = SCHOOL_TIMEZONE,
): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);

  const partValue = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value || '';

  return {
    date: `${partValue('year')}-${partValue('month')}-${partValue('day')}`,
    time: `${partValue('hour')}:${partValue('minute')}`,
  };
}

/**
 * Subjects carry section codes such as "7A" while classes use "Grade 7A"
 * plus a numeric grade_level. Accept either an exact section match or a
 * grade-level match. Mirrors the attendance service rule.
 */
export function subjectMatchesClass(
  subject: { grade_level?: string | null },
  classroom?: { name?: string; grade_level?: string | number } | null,
): boolean {
  if (!classroom) return true;

  const token = (value?: string | number | null) =>
    String(value ?? '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
  const grade = (value?: string | number | null) =>
    String(value ?? '').match(/\d+/)?.[0] || '';

  const subjectToken = token(subject.grade_level);
  const classToken = token(classroom.name);
  const classGrade = grade(classroom.grade_level);

  return (
    (!!classToken && subjectToken === classToken) ||
    (!!classGrade && subjectToken.startsWith(classGrade))
  );
}

/** Returns the period that contains `now`, or null outside school hours. */
export function currentSlot(
  now: Date = new Date(),
  timeZone: string = SCHOOL_TIMEZONE,
): SchoolSlot | null {
  const { weekday, minutes } = schoolTimeParts(now, timeZone);
  if (weekday === 0) return null;

  const period = SCHOOL_PERIODS.find(
    (item) => minutes >= minutesOf(item.start) && minutes < minutesOf(item.end),
  );

  return period ? { weekday, periodId: period.id } : null;
}

/** Returns the next school slot after `now` (skipping Sunday and breaks). */
export function nextSlot(
  now: Date = new Date(),
  timeZone: string = SCHOOL_TIMEZONE,
): SchoolSlot | null {
  const { weekday, minutes } = schoolTimeParts(now, timeZone);

  const laterToday = SCHOOL_PERIODS.find(
    (period) => minutesOf(period.start) > minutes,
  );
  if (weekday !== 0 && laterToday) {
    return { weekday, periodId: laterToday.id };
  }

  let nextDay = weekday + 1;
  if (nextDay > 6) nextDay = 1;
  return { weekday: nextDay, periodId: SCHOOL_PERIODS[0].id };
}

import {
  SCHOOL_DAYS,
  SCHOOL_PERIODS,
  currentSlot,
  nextSlot,
  schoolClock,
  subjectMatchesClass,
} from './schedule.constants'

describe('school schedule constants', () => {
  it('defines seven one-hour periods across the two sessions', () => {
    expect(SCHOOL_DAYS.map((day) => day.short)).toEqual([
      'Mon',
      'Tue',
      'Wed',
      'Thu',
      'Fri',
      'Sat',
    ])
    expect(SCHOOL_PERIODS).toHaveLength(7)
    expect(
      SCHOOL_PERIODS.filter((period) => period.session === 'morning'),
    ).toHaveLength(4)
    expect(
      SCHOOL_PERIODS.filter((period) => period.session === 'afternoon'),
    ).toHaveLength(3)
    expect(SCHOOL_PERIODS[6].end).toBe('17:00')
  })

  it('reads wall-clock time in the school timezone', () => {
    // 02:05 UTC is 09:05 in Phnom Penh (UTC+7).
    expect(schoolClock(new Date('2026-11-23T02:05:00Z'))).toEqual({
      date: '2026-11-23',
      time: '09:05',
    })
  })

  it('finds the period containing the current moment', () => {
    expect(currentSlot(new Date('2026-11-23T02:00:00Z'))).toEqual({
      weekday: 1,
      periodId: 3,
    })
    // 04:30 UTC is 11:30 local — the lunch break.
    expect(currentSlot(new Date('2026-11-23T04:30:00Z'))).toBeNull()
  })

  it('finds the next school slot, skipping breaks and Sunday', () => {
    expect(nextSlot(new Date('2026-11-23T03:30:00Z'))).toEqual({
      weekday: 1,
      periodId: 5,
    })
    // Saturday 16:00 local has no later period today, so Monday is next.
    expect(nextSlot(new Date('2026-11-28T09:00:00Z'))).toEqual({
      weekday: 1,
      periodId: 1,
    })
    // Sunday morning is not a school day.
    expect(nextSlot(new Date('2026-11-29T02:00:00Z'))).toEqual({
      weekday: 1,
      periodId: 1,
    })
  })

  it('matches section codes against class names and grade levels', () => {
    const classroom = { name: 'Grade 7A', grade_level: '7' }
    expect(subjectMatchesClass({ grade_level: '7A' }, classroom)).toBe(true)
    // Like attendance, a subject from the same grade is accepted.
    expect(subjectMatchesClass({ grade_level: '7B' }, classroom)).toBe(true)
    expect(subjectMatchesClass({ grade_level: '9B' }, classroom)).toBe(false)
  })
})

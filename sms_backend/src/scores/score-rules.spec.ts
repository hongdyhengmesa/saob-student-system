import {
  gradeNumber,
  subjectMaxScore,
  totalMaxScore,
  validateSubjectMarks,
} from './score-rules'

describe('score full-mark rules', () => {
  it('extracts the numeric grade from class labels', () => {
    expect(gradeNumber('7A')).toBe(7)
    expect(gradeNumber('Grade 8B')).toBe(8)
    expect(gradeNumber(9)).toBe(9)
    expect(gradeNumber('')).toBeNull()
  })

  it('gives Math and Khmer 100 points in grades 7, 8 and 9', () => {
    for (const grade of ['7A', '8B', '9A']) {
      expect(subjectMaxScore('math', grade)).toBe(100)
      expect(subjectMaxScore('khmer', grade)).toBe(100)
    }

    expect(subjectMaxScore('math', '6A')).toBe(50)
    expect(subjectMaxScore('khmer', '10A')).toBe(50)
  })

  it('keeps Physics and English at 50 points in every grade', () => {
    for (const grade of ['7A', '8B', '9A', '10A']) {
      expect(subjectMaxScore('physics', grade)).toBe(50)
      expect(subjectMaxScore('english', grade)).toBe(50)
    }
  })

  it('gives Biology, Geography, History and Chemistry 35 points in Grade 9 only', () => {
    for (const key of ['biology', 'geography', 'history', 'chemistry']) {
      expect(subjectMaxScore(key, '9A')).toBe(35)
      expect(subjectMaxScore(key, 'Grade 9B')).toBe(35)
      expect(subjectMaxScore(key, 9)).toBe(35)
      expect(subjectMaxScore(key, '7A')).toBe(50)
      expect(subjectMaxScore(key, '8B')).toBe(50)
    }
  })

  it('uses 500 full marks in grades 7/8, 440 in Grade 9 and 400 elsewhere', () => {
    expect(totalMaxScore('7A')).toBe(500)
    expect(totalMaxScore('8B')).toBe(500)
    expect(totalMaxScore('9A')).toBe(440)
    expect(totalMaxScore('10A')).toBe(400)
  })

  it('rejects marks above the grade-aware maximum', () => {
    const marks = {
      math: 100,
      khmer: 100,
      physics: 50,
      chemistry: 50,
      biology: 50,
      geography: 50,
      history: 50,
      english: 50,
    }

    expect(validateSubjectMarks(marks, '7A')).toEqual([])
    expect(validateSubjectMarks(marks, '8B')).toEqual([])

    expect(validateSubjectMarks(marks, '9A')).toEqual([
      'chemistry must be between 0 and 35',
      'biology must be between 0 and 35',
      'geography must be between 0 and 35',
      'history must be between 0 and 35',
    ])

    expect(
      validateSubjectMarks(
        { ...marks, chemistry: 35, biology: 35, geography: 35, history: 35 },
        '9A',
      ),
    ).toEqual([])

    expect(validateSubjectMarks({ ...marks, math: 101 }, '7A')).toEqual([
      'math must be between 0 and 100',
    ])
  })
})

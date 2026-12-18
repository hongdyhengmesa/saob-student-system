import 'reflect-metadata'

import { plainToInstance } from 'class-transformer'
import { validate } from 'class-validator'

import { AttemptAnswerInputDto } from './attempt-answer-input.dto'
import { CreateAssessmentDto } from './create-assessment.dto'
import { CreateLessonDto } from './create-lesson.dto'
import { CreateQuestionDto } from './create-question.dto'
import { GradeAnswerDto } from './grade-answer.dto'

const validQuestion = {
  course_id: 7,
  prompt: '2 + 2?',
  options: [
    { label: '4', is_correct: true },
    { label: '5', is_correct: false },
  ],
}

describe('E-learning v3 request contracts', () => {
  it('requires at least two options with labels for choice questions', async () => {
    const single = plainToInstance(CreateQuestionDto, {
      ...validQuestion,
      options: [validQuestion.options[0]],
    })
    const unlabeled = plainToInstance(CreateQuestionDto, {
      ...validQuestion,
      options: [{ label: '', is_correct: true }, validQuestion.options[1]],
    })

    expect((await validate(single)).some((e) => e.property === 'options')).toBe(
      true,
    )
    expect((await validate(unlabeled)).some((e) => e.property === 'options')).toBe(
      true,
    )
    expect(await validate(plainToInstance(CreateQuestionDto, validQuestion))).toHaveLength(
      0,
    )
  })

  it('accepts checkbox and long-answer question shapes but not unknown types', async () => {
    const multiple = plainToInstance(CreateQuestionDto, {
      course_id: 7,
      type: 'multiple_choice',
      prompt: 'Which are even?',
      options: [
        { label: '2', is_correct: true },
        { label: '3', is_correct: false },
        { label: '4', is_correct: true },
      ],
    })
    const longAnswer = plainToInstance(CreateQuestionDto, {
      course_id: 7,
      type: 'long_answer',
      prompt: 'Explain your answer.',
      expected_answer: 'Show each step.',
    })
    const unknownType = plainToInstance(CreateQuestionDto, {
      ...validQuestion,
      type: 'true_false',
    })

    expect(await validate(multiple)).toHaveLength(0)
    expect(await validate(longAnswer)).toHaveLength(0)
    expect((await validate(unknownType)).some((e) => e.property === 'type')).toBe(
      true,
    )
  })

  it('accepts each answer shape and rejects malformed option id lists', async () => {
    const single = plainToInstance(AttemptAnswerInputDto, {
      question_id: 3,
      option_id: 11,
    })
    const multiple = plainToInstance(AttemptAnswerInputDto, {
      question_id: 4,
      option_ids: [21, 22],
    })
    const longAnswer = plainToInstance(AttemptAnswerInputDto, {
      question_id: 5,
      answer_text: 'A paragraph answer.',
    })
    const malformed = plainToInstance(AttemptAnswerInputDto, {
      question_id: 4,
      option_ids: ['abc'],
    })

    expect(await validate(single)).toHaveLength(0)
    expect(await validate(multiple)).toHaveLength(0)
    expect(await validate(longAnswer)).toHaveLength(0)
    expect((await validate(malformed)).some((e) => e.property === 'option_ids')).toBe(
      true,
    )
  })

  it('allows a negative manual deduction within the integer range', async () => {
    const valid = plainToInstance(GradeAnswerDto, { points: 4 })
    // A teacher can deduct points from a wrong choice answer.
    const deduction = plainToInstance(GradeAnswerDto, { points: -1 })
    const tooHigh = plainToInstance(GradeAnswerDto, { points: 101 })
    const tooLow = plainToInstance(GradeAnswerDto, { points: -101 })

    expect(await validate(valid)).toHaveLength(0)
    expect(await validate(deduction)).toHaveLength(0)
    expect((await validate(tooHigh)).some((e) => e.property === 'points')).toBe(
      true,
    )
    expect((await validate(tooLow)).some((e) => e.property === 'points')).toBe(
      true,
    )
  })

  it('rejects unknown assessment kinds and invalid dates', async () => {
    const badKind = plainToInstance(CreateAssessmentDto, {
      course_id: 7,
      kind: 'homework',
      title: 'Wrong kind',
    })
    const badDate = plainToInstance(CreateAssessmentDto, {
      course_id: 7,
      kind: 'quiz',
      title: 'Bad date',
      ends_at: 'yesterday',
    })

    expect((await validate(badKind)).some((e) => e.property === 'kind')).toBe(true)
    expect((await validate(badDate)).some((e) => e.property === 'ends_at')).toBe(true)
  })

  it('accepts assignment as an assessment kind', async () => {
    const assignment = plainToInstance(CreateAssessmentDto, {
      course_id: 7,
      kind: 'assignment',
      title: 'Homework 1',
    })

    expect(await validate(assignment)).toEqual([])
  })

  it('accepts uploaded media paths but not file URLs in lessons', async () => {
    const uploaded = plainToInstance(CreateLessonDto, {
      title: 'Intro',
      type: 'video',
      content_url: '/media/lessons/123e4567-e89b-12d3-a456-426614174000.mp4',
    })
    const external = plainToInstance(CreateLessonDto, {
      title: 'Intro',
      type: 'video',
      content_url: 'https://cdn.example.com/intro.mp4',
    })
    const unsafe = plainToInstance(CreateLessonDto, {
      title: 'Intro',
      type: 'video',
      content_url: 'file:///etc/passwd',
    })

    expect(await validate(uploaded)).toHaveLength(0)
    expect(await validate(external)).toHaveLength(0)
    expect((await validate(unsafe)).some((e) => e.property === 'content_url')).toBe(
      true,
    )
  })
})

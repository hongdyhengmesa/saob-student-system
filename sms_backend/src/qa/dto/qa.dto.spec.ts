import 'reflect-metadata'

import { plainToInstance } from 'class-transformer'
import { validate } from 'class-validator'

import { CreateAnswerDto } from './create-answer.dto'
import { CreateQuestionDto } from './create-question.dto'
import { CreateReportDto } from './create-report.dto'
import { FindQuestionsQueryDto } from './find-questions-query.dto'
import { FindReportsQueryDto } from './find-reports-query.dto'
import { ModerateContentDto } from './moderate-content.dto'
import { ResolveReportDto } from './resolve-report.dto'
import { VerifyAnswerDto } from './verify-answer.dto'

describe('Help hub request contracts', () => {
  it('requires a subject, title and body for a new question', async () => {
    const missingSubject = plainToInstance(CreateQuestionDto, {
      title: 'Help',
      body: 'Please help',
    })
    const shortTitle = plainToInstance(CreateQuestionDto, {
      subject_id: 3,
      title: 'Hi',
      body: 'Please help',
    })
    const valid = plainToInstance(CreateQuestionDto, {
      subject_id: 3,
      title: 'How do fractions work?',
      body: 'I get stuck when the denominators differ.',
    })

    expect(
      (await validate(missingSubject)).some(
        (error) => error.property === 'subject_id',
      ),
    ).toBe(true)
    expect(
      (await validate(shortTitle)).some((error) => error.property === 'title'),
    ).toBe(true)
    expect(await validate(valid)).toHaveLength(0)
  })

  it('rejects empty answers and oversized bodies', async () => {
    const empty = plainToInstance(CreateAnswerDto, { body: '' })
    const huge = plainToInstance(CreateAnswerDto, { body: 'x'.repeat(5001) })

    expect(
      (await validate(empty)).some((error) => error.property === 'body'),
    ).toBe(true)
    expect(
      (await validate(huge)).some((error) => error.property === 'body'),
    ).toBe(true)
  })

  it('coerces question filters and rejects unknown statuses and sorts', async () => {
    const valid = plainToInstance(FindQuestionsQueryDto, {
      subject_id: '3',
      status: 'open',
      sort: 'unanswered',
      mine: 'true',
      page: '2',
      limit: '10',
    })
    const invalid = plainToInstance(FindQuestionsQueryDto, {
      status: 'deleted',
      sort: 'popular',
      limit: '500',
    })

    expect(await validate(valid)).toHaveLength(0)
    expect(valid.subject_id).toBe(3)
    expect(valid.mine).toBe(true)

    const errors = await validate(invalid)
    expect(errors.some((error) => error.property === 'status')).toBe(true)
    expect(errors.some((error) => error.property === 'sort')).toBe(true)
    expect(errors.some((error) => error.property === 'limit')).toBe(true)
  })

  it('accepts the top question sort', async () => {
    const dto = plainToInstance(FindQuestionsQueryDto, { sort: 'top' })

    expect(await validate(dto)).toHaveLength(0)
  })

  it('requires an explicit visibility value when moderating', async () => {
    const missing = plainToInstance(ModerateContentDto, {
      reason: 'Off topic',
    })
    const valid = plainToInstance(ModerateContentDto, {
      hidden: true,
      reason: 'Off topic',
    })

    expect(
      (await validate(missing)).some((error) => error.property === 'hidden'),
    ).toBe(true)
    expect(await validate(valid)).toHaveLength(0)
  })

  it('validates a content report target, reason and details', async () => {
    const missingTarget = plainToInstance(CreateReportDto, {
      reason: 'spam',
    })
    const badReason = plainToInstance(CreateReportDto, {
      target_type: 'answer',
      target_id: 2,
      reason: 'boring',
    })
    const valid = plainToInstance(CreateReportDto, {
      target_type: 'answer',
      target_id: '2',
      reason: 'off_topic',
      details: 'This does not answer the question.',
    })

    expect(
      (await validate(missingTarget)).some(
        (error) => error.property === 'target_type',
      ),
    ).toBe(true)
    expect(
      (await validate(badReason)).some((error) => error.property === 'reason'),
    ).toBe(true)
    expect(await validate(valid)).toHaveLength(0)
    expect(valid.target_id).toBe(2)
  })

  it('requires a boolean verification flag', async () => {
    const valid = plainToInstance(VerifyAnswerDto, { verified: true })
    const invalid = plainToInstance(VerifyAnswerDto, { verified: 'yes' })

    expect(await validate(valid)).toHaveLength(0)
    expect(
      (await validate(invalid)).some(
        (error) => error.property === 'verified',
      ),
    ).toBe(true)
  })

  it('only allows resolving or dismissing a report', async () => {
    const resolved = plainToInstance(ResolveReportDto, {
      status: 'resolved',
      hidden: true,
    })
    const pending = plainToInstance(ResolveReportDto, { status: 'pending' })

    expect(await validate(resolved)).toHaveLength(0)
    expect(
      (await validate(pending)).some((error) => error.property === 'status'),
    ).toBe(true)
  })

  it('coerces moderation queue filters and rejects unknown statuses', async () => {
    const valid = plainToInstance(FindReportsQueryDto, {
      status: 'pending',
      page: '2',
      limit: '10',
    })
    const invalid = plainToInstance(FindReportsQueryDto, {
      status: 'closed',
      limit: '500',
    })

    expect(await validate(valid)).toHaveLength(0)
    expect(valid.page).toBe(2)

    const errors = await validate(invalid)
    expect(errors.some((error) => error.property === 'status')).toBe(true)
    expect(errors.some((error) => error.property === 'limit')).toBe(true)
  })
})

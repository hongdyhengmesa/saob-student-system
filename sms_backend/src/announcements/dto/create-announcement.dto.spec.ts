import { plainToInstance } from 'class-transformer'
import { validate } from 'class-validator'

import { CreateAnnouncementDto } from './create-announcement.dto'

const dtoWith = (link_url: string) =>
  plainToInstance(CreateAnnouncementDto, { title: 'Notice', link_url })

describe('CreateAnnouncementDto.link_url', () => {
  it('rejects executable javascript: links', async () => {
    const errors = await validate(dtoWith('javascript:alert(1)'))
    expect(errors.some((error) => error.property === 'link_url')).toBe(true)
  })

  it('accepts an https link', async () => {
    expect(await validate(dtoWith('https://example.com/notice'))).toHaveLength(0)
  })

  it('treats an empty form input as no link', async () => {
    expect(await validate(dtoWith(''))).toHaveLength(0)
  })
})

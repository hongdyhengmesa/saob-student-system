import { escapeLike } from './like.util'

describe('escapeLike', () => {
  it('escapes LIKE metacharacters so search input stays literal', () => {
    expect(escapeLike('50%_\\off')).toBe('50\\%\\_\\\\off')
  })

  it('leaves ordinary text unchanged', () => {
    expect(escapeLike('STU-001')).toBe('STU-001')
  })
})

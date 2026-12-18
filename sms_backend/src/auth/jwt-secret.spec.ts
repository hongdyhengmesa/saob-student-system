import { ConfigService } from '@nestjs/config'

import { getJwtSecret } from './jwt-secret'

const configWith = (secret?: string) =>
  ({ get: () => secret } as unknown as ConfigService)

describe('getJwtSecret', () => {
  it('accepts a long random secret', () => {
    const secret = 'a'.repeat(64)
    expect(getJwtSecret(configWith(secret))).toBe(secret)
  })

  it.each([undefined, '', 'secretKey', 'short'.repeat(2)])(
    'rejects the weak or missing secret %p',
    (secret) => {
      expect(() => getJwtSecret(configWith(secret))).toThrow(/JWT_SECRET/)
    },
  )
})

import { ConfigService } from '@nestjs/config'

const KNOWN_WEAK_SECRETS = new Set([
  'secretkey',
  'secret',
  'changeme',
  'change-me',
  'replace-with-a-long-random-secret',
  'your-secret-key',
])

/**
 * Read the JWT signing secret without ever falling back to a guessable value.
 *
 * A fallback turns a missing environment variable into an authentication
 * bypass: anyone who knows the fallback can sign tokens for any user. The
 * application must fail at startup instead.
 */
export function getJwtSecret(configService: ConfigService): string {
  const secret = configService.get<string>('JWT_SECRET')?.trim()

  if (
    !secret ||
    secret.length < 32 ||
    KNOWN_WEAK_SECRETS.has(secret.toLowerCase())
  ) {
    throw new Error(
      'JWT_SECRET must be a unique random string of at least 32 characters. ' +
        'Generate one with: openssl rand -hex 32',
    )
  }

  return secret
}

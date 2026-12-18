/**
 * Preflight checker for the environment variables this backend actually reads.
 *
 * It loads ./env if present, then validates production values without printing
 * any secret. Run: npm run env:check
 */
const fs = require('fs')
const path = require('path')

const errors = []
const warnings = []

function error(message) {
  errors.push(message)
}

function warn(message) {
  warnings.push(message)
}

function loadDotEnv() {
  const file = path.join(process.cwd(), '.env')
  if (!fs.existsSync(file)) return

  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/)
    if (!match) continue
    if (process.env[match[1]] !== undefined) continue

    let value = match[2]
    const quote = value[0]
    if ((quote === '"' || quote === "'") && value.endsWith(quote)) {
      value = value.slice(1, -1)
    }
    process.env[match[1]] = value
  }
}

const PLACEHOLDER_PATTERNS = [
  /replace[_-]?me/i,
  /replace[_-]with[_-]/i,
  /your[_-]/i,
  /change[_-]?me/i,
  /paste[_-]/i,
  /(^|[/@.])example([.\-/]|$)/i,
  /^dummy$/i,
  /^xxx+$/i,
  /<[^>]+>/,
  /\.{3,}/,
]

function hasPlaceholder(value) {
  const text = String(value || '').trim()
  return PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(text))
}

function isPositiveInteger(value, label, { required = false } = {}) {
  if (value === undefined || value === '') {
    if (required) error(`${label} is missing`)
    return
  }

  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed <= 0) {
    error(`${label} must be a positive integer`)
  }
}

function isBooleanLike(value, label, allowed = ['true', 'false']) {
  if (value === undefined || value === '') return
  if (!allowed.includes(String(value).trim().toLowerCase())) {
    warn(`${label} should be one of: ${allowed.join(', ')}`)
  }
}

function validateJwtSecret() {
  const secret = (process.env.JWT_SECRET || '').trim()

  if (!secret) {
    error(
      'JWT_SECRET is missing. Generate it with: openssl rand -hex 32',
    )
    return
  }
  if (secret.length < 32) {
    error(`JWT_SECRET is too short (${secret.length} characters; need at least 32)`)
    return
  }
  if (hasPlaceholder(secret)) {
    error('JWT_SECRET is still a placeholder; generate a real random value')
  }
}

function validateCors(production) {
  const origins = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)

  if (origins.length === 0) {
    if (production) {
      error('CORS_ORIGIN must list the real Netlify origin in production')
    } else {
      warn('CORS_ORIGIN is empty; development falls back to localhost origins')
    }
    return
  }

  for (const origin of origins) {
    if (hasPlaceholder(origin)) {
      error('CORS_ORIGIN still contains a placeholder such as your-site/example')
      continue
    }

    try {
      const parsed = new URL(origin)
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        error(`CORS_ORIGIN has an unsupported protocol: ${origin}`)
      }
      if (parsed.pathname !== '/' || parsed.search || parsed.hash) {
        error(`CORS_ORIGIN must be an origin only, no path: ${origin}`)
      }
      if (origin.endsWith('/')) {
        warn(`CORS_ORIGIN has a trailing slash: ${origin}`)
      }
      if (production && parsed.protocol === 'http:' && parsed.hostname !== 'localhost') {
        warn(`CORS_ORIGIN uses http in production: ${origin}`)
      }
    } catch {
      error(`CORS_ORIGIN is not a valid URL: ${origin}`)
    }
  }
}

function validateDatabase(production) {
  const url = process.env.DATABASE_URL || ''

  if (!url) {
    if (production) {
      error(
        'DATABASE_URL is missing. Use the Render Postgres External Database URL',
      )
    } else {
      warn('DATABASE_URL is unset; local DB_HOST/DB_PORT/DB_* values will be used')
    }
  } else {
    if (
      hasPlaceholder(url) ||
      url.includes('user:password@host') ||
      /@base(?::|\/)/i.test(url)
    ) {
      error('DATABASE_URL is still a placeholder; use the Render Postgres URL')
    } else if (!/^postgres(?:ql)?:\/\//i.test(url)) {
      error('DATABASE_URL must start with postgresql:// or postgres://')
    }
  }

  if ((process.env.DB_HOST || '').trim().toLowerCase() === 'base') {
    error('DB_HOST is "base"; remove it or use the Render DATABASE_URL')
  }

  isBooleanLike(process.env.DB_SSL, 'DB_SSL', [
    'false',
    '0',
    'true',
    'unverified',
  ])
  if (production && ['false', '0'].includes(String(process.env.DB_SSL || '').toLowerCase())) {
    warn('DB_SSL is disabled in production; hosted Postgres normally needs TLS')
  }

  if (process.env.DB_SYNCHRONIZE === undefined) {
    warn('DB_SYNCHRONIZE is unset; production must set it explicitly')
  } else {
    isBooleanLike(process.env.DB_SYNCHRONIZE, 'DB_SYNCHRONIZE')
    if (production && process.env.DB_SYNCHRONIZE === 'true') {
      warn('DB_SYNCHRONIZE=true should be used only for the first empty-database deploy')
    }
  }

  isBooleanLike(process.env.DB_LOGGING, 'DB_LOGGING')
  isPositiveInteger(process.env.DB_POOL_MAX, 'DB_POOL_MAX')
  isPositiveInteger(process.env.DB_POOL_IDLE_MS, 'DB_POOL_IDLE_MS')
  isPositiveInteger(
    process.env.DB_POOL_CONNECT_TIMEOUT_MS,
    'DB_POOL_CONNECT_TIMEOUT_MS',
  )

  if (url && ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USERNAME', 'DB_PASSWORD'].some((key) => process.env[key])) {
    warn('DB_HOST/DB_PORT/DB_NAME/DB_USERNAME/DB_PASSWORD are ignored because DATABASE_URL is set')
  }
}

function validateServer() {
  if (process.env.NODE_ENV === undefined) {
    warn('NODE_ENV is unset; the app behaves as development')
  }

  if (process.env.API_PREFIX) {
    warn('API_PREFIX is set but the Vue frontend calls paths without a prefix')
  }

  isBooleanLike(process.env.COMPRESS_RESPONSES, 'COMPRESS_RESPONSES')
  isBooleanLike(process.env.MAINTENANCE_MODE, 'MAINTENANCE_MODE')
  isPositiveInteger(process.env.MAINTENANCE_RETRY_SECONDS, 'MAINTENANCE_RETRY_SECONDS')

  const trustProxy = (process.env.TRUST_PROXY || '').trim()
  if (
    trustProxy &&
    !['false', '0', 'true'].includes(trustProxy.toLowerCase()) &&
    !/^\d+$/.test(trustProxy) &&
    !/^[0-9a-f.:/, ]+$/i.test(trustProxy)
  ) {
    warn('TRUST_PROXY should be 1, false, a hop count, or an IP/CIDR list')
  }

  const keepAlive = Number(process.env.HTTP_KEEP_ALIVE_MS || 65000)
  const headersTimeout = Number(process.env.HTTP_HEADERS_TIMEOUT_MS || 66000)
  isPositiveInteger(process.env.HTTP_KEEP_ALIVE_MS, 'HTTP_KEEP_ALIVE_MS')
  isPositiveInteger(process.env.HTTP_HEADERS_TIMEOUT_MS, 'HTTP_HEADERS_TIMEOUT_MS')
  if (headersTimeout <= keepAlive) {
    warn('HTTP_HEADERS_TIMEOUT_MS should be greater than HTTP_KEEP_ALIVE_MS')
  }

  isPositiveInteger(process.env.MEDIA_MAX_UPLOAD_MB, 'MEDIA_MAX_UPLOAD_MB')
}

function validateAdmin(production) {
  const email = process.env.ADMIN_EMAIL || 'admin@gmail.com'
  if (hasPlaceholder(email)) error('ADMIN_EMAIL is still a placeholder')

  const password = process.env.ADMIN_PASSWORD || ''
  if (production) {
    if (!password) {
      error('ADMIN_PASSWORD is required in production to seed the first admin')
    } else if (hasPlaceholder(password)) {
      error('ADMIN_PASSWORD is still a placeholder')
    }
  }

  if (process.env.ADMIN_USERNAME && hasPlaceholder(process.env.ADMIN_USERNAME)) {
    error('ADMIN_USERNAME is still a placeholder')
  }
}

function validateMail(production) {
  const keys = [
    'MAIL_OAUTH_USER',
    'MAIL_OAUTH_CLIENT_ID',
    'MAIL_OAUTH_CLIENT_SECRET',
    'MAIL_OAUTH_REFRESH_TOKEN',
  ]
  const present = keys.filter((key) => process.env[key]?.trim())

  if (present.length > 0 && present.length < keys.length) {
    error(`Incomplete Gmail OAuth2 config; missing: ${keys.filter((key) => !present.includes(key)).join(', ')}`)
    return
  }

  if (present.length === 0) {
    if (production) {
      warn('MAIL_OAUTH_* is empty; password reset emails will fail')
    }
    return
  }

  for (const key of keys) {
    if (hasPlaceholder(process.env[key])) error(`${key} is still a placeholder`)
  }

  const user = process.env.MAIL_OAUTH_USER || ''
  if (!/^\S+@\S+\.\S+$/.test(user)) {
    warn('MAIL_OAUTH_USER does not look like an email address')
  }

  if (process.env.MAIL_FROM && hasPlaceholder(process.env.MAIL_FROM)) {
    error('MAIL_FROM is still a placeholder')
  }
}

function validateObsoleteKeys() {
  if (process.env.FRONTEND_URL) {
    warn('FRONTEND_URL is not read by this project; remove it from Render')
  }
  if (process.env.VITE_API_URL) {
    warn('VITE_API_URL belongs in Netlify, not in the Render API service')
  }
}

loadDotEnv()
const production = (process.env.NODE_ENV || '').toLowerCase() === 'production'

validateJwtSecret()
validateCors(production)
validateDatabase(production)
validateServer()
validateAdmin(production)
validateMail(production)
validateObsoleteKeys()

if (errors.length > 0) {
  console.error(`Environment check FAILED (${errors.length} error(s)):`)
  for (const message of errors) console.error(`  - ${message}`)
  if (warnings.length > 0) {
    console.error(`Warnings (${warnings.length}):`)
    for (const message of warnings) console.error(`  - ${message}`)
  }
  process.exit(1)
}

console.log(
  `Environment check PASSED${warnings.length ? ` with ${warnings.length} warning(s)` : ''}`,
)
for (const message of warnings) console.warn(`  - ${message}`)

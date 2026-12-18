import { NestFactory } from '@nestjs/core'
import { Logger, ValidationPipe } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import compression from 'compression'
import helmet from 'helmet'
import type { NextFunction, Request, Response } from 'express'

import { AppModule } from './app.module'
import {
  getMaintenanceMessage,
  getMaintenanceRetrySeconds,
  getMaintenanceUntil,
  isMaintenanceEnabled,
} from './common/maintenance'
import { MaintenanceService } from './maintenance/maintenance.service'
import { RoleId } from './users/entities/user.entity'

function positiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback
}

/**
 * Behind a hosted reverse proxy, throttling must use the forwarded client IP.
 * Default stays false because trusting X-Forwarded-For from an untrusted
 * client would let callers bypass rate limits.
 */
function trustProxyOption(): number | string[] | false {
  const raw = (process.env.TRUST_PROXY || '').trim()

  if (!raw || raw === 'false' || raw === '0') return false
  if (raw === 'true') return 1

  const hops = Number(raw)
  if (Number.isInteger(hops) && hops > 0) return hops

  const addresses = raw
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)

  return addresses.length > 0 ? addresses : false
}

/** Status, health and sign-in stay reachable while maintenance is on. */
function isExemptPath(req: Request): boolean {
  return (
    req.method === 'OPTIONS' ||
    /(^|\/)(maintenance|health)$/.test(req.path) ||
    /(^|\/)auth\/(login|forgot-password|reset-password)$/.test(req.path)
  )
}

/** Admins keep API access so they can turn maintenance off from Settings. */
function isAdminRequest(req: Request, jwtService: JwtService | null): boolean {
  if (!jwtService) return false

  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return false

  try {
    const payload = jwtService.verify<{ role_id?: number }>(header.slice(7))
    return payload?.role_id === RoleId.ADMIN
  } catch {
    return false
  }
}

function blockRequest(
  res: Response,
  retryAfterSeconds: number,
  message: string,
  until: string | null,
) {
  res.setHeader('Retry-After', String(retryAfterSeconds))
  res.status(503).json({
    statusCode: 503,
    code: 'MAINTENANCE_MODE',
    message,
    until,
    retryAfterSeconds,
  })
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  const logger = new Logger('Bootstrap')

  const trustProxy = trustProxyOption()
  if (trustProxy !== false) {
    app.getHttpAdapter().getInstance().set('trust proxy', trustProxy)
  }

  // Keep connections warm between requests from the same client/browser.
  // headersTimeout must stay above keepAliveTimeout so idle sockets are not
  // closed for the wrong reason.
  const server = app.getHttpServer()
  const keepAliveTimeout = positiveInt(process.env.HTTP_KEEP_ALIVE_MS, 65_000)
  server.keepAliveTimeout = keepAliveTimeout
  server.headersTimeout = Math.max(
    positiveInt(process.env.HTTP_HEADERS_TIMEOUT_MS, 66_000),
    keepAliveTimeout + 1_000,
  )

  const apiPrefix = process.env.API_PREFIX?.trim()

  // Log only genuinely slow requests so hot paths stay cheap. Query strings
  // are intentionally omitted (they can carry tokens or search text).
  app.use((req: Request, res: Response, next: NextFunction) => {
    const startedAt = process.hrtime.bigint()
    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000
      if (durationMs >= 1_000) {
        logger.warn(
          `Slow request ${req.method} ${req.baseUrl}${req.path} ${res.statusCode} in ${durationMs.toFixed(0)}ms`,
        )
      }
    })
    next()
  })

  if (apiPrefix) {
    app.setGlobalPrefix(apiPrefix)
  }

  // Compress larger JSON responses. List endpoints (students, scores, qa,
  // announcements) can be hundreds of KB; gzip/zstd cuts transfer time and
  // bandwidth on repeated reads. Small responses are skipped via the threshold.
  if (process.env.COMPRESS_RESPONSES !== 'false') {
    app.use(compression({ threshold: 1024 }))
  }

  // Security headers: HSTS, X-Content-Type-Options, X-Frame-Options, CSP, etc.
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          baseUri: ["'self'"],
          frameAncestors: ["'none'"],
          objectSrc: ["'none'"],
        },
      },
      referrerPolicy: { policy: 'no-referrer' },
    }),
  )

  // CORS must fail closed: a missing allowlist must never mean "any origin".
  const configuredOrigins = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)

  if (process.env.NODE_ENV === 'production' && configuredOrigins.length === 0) {
    throw new Error('CORS_ORIGIN must list the allowed frontend origins in production')
  }

  app.enableCors({
    origin:
      configuredOrigins.length > 0
        ? configuredOrigins
        : ['http://localhost:5173', 'http://localhost:3000'],
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })

  // Maintenance mode blocks normal API traffic with 503. The runtime switch
  // lives in the database, while the env flag remains an emergency override.
  // Status, health and sign-in stay reachable; admins keep access so they can
  // turn maintenance off from Settings without a restart.
  // Registered after CORS so browsers can read the 503 response.
  let maintenanceService: MaintenanceService | null = null
  try {
    maintenanceService = app.get(MaintenanceService)
  } catch {
    maintenanceService = null
  }

  let jwtService: JwtService | null = null
  try {
    // JwtService is registered inside AuthModule; resolve it globally. If it
    // is unavailable, degrade gracefully to "no admin bypass".
    jwtService = app.get(JwtService, { strict: false })
  } catch {
    jwtService = null
  }

  app.use(async (req: Request, res: Response, next: NextFunction) => {
    if (isExemptPath(req)) {
      return next()
    }

    try {
      const status = await maintenanceService?.getStatus()

      if (!status?.enabled) {
        return next()
      }

      if (isAdminRequest(req, jwtService)) {
        return next()
      }

      blockRequest(
        res,
        status.retryAfterSeconds,
        status.message,
        status.until,
      )
    } catch {
      // A missing settings table (fresh deploy) must not take the API down.
      // Fall back to the env flag, which is always safe to read.
      if (isMaintenanceEnabled()) {
        blockRequest(
          res,
          getMaintenanceRetrySeconds(),
          getMaintenanceMessage(),
          getMaintenanceUntil(),
        )
        return
      }

      logger.warn('Maintenance status lookup failed; allowing request')
      next()
    }
  })

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      // Reject unknown fields instead of silently dropping them. This is a
      // deliberate contract tightening: clients must only send documented
      // fields, which blocks mass-assignment attempts at the boundary.
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: false,
      },
    }),
  )

  app.enableShutdownHooks()

  const port = Number(process.env.PORT) || 3000
  await app.listen(port)

  logger.log(`🚀 EduCore API running on http://localhost:${port}`)
}

bootstrap()

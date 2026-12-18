import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { APP_GUARD } from '@nestjs/core'
import { TypeOrmModule } from '@nestjs/typeorm'
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler'

import { AppController } from './app.controller'
import { AppService } from './app.service'

import { AuthModule } from './auth/auth.module'
import { UsersModule } from './users/users.module'
import { StudentsModule } from './students/students.module'
import { TeachersModule } from './teachers/teachers.module'
import { SubjectsModule } from './subjects/subjects.module'
import { ScoresModule } from './scores/scores.module'
import { SemestersModule } from './semesters/semesters.module'
import { ReportsModule } from './reports/reports.module'
import { TeacherSubjectsModule } from './teacher-subjects/teacher-subjects.module'
import { ClassesModule } from './classes/classes.module'
import { AttendanceModule } from './attendance/attendance.module'
import { SettingsModule } from './settings/settings.module'
import { AnnouncementsModule } from './announcements/announcements.module'
import { ScheduleModule } from './schedule/schedule.module'
import { MaintenanceModule } from './maintenance/maintenance.module'
import { ElearningModule } from './elearning/elearning.module'
import { NotificationsModule } from './notifications/notifications.module'
import { QaModule } from './qa/qa.module'
import { StudentSpinModule } from './student-spin/student-spin.module'

import { JwtAuthGuard } from './auth/guards/jwt-auth.guard'
import { RolesGuard } from './auth/guards/roles.guard'

/**
 * Build the PostgreSQL connection string.
 *
 * `DATABASE_URL` wins when present (useful for hosted databases such as
 * Render/Neon). Otherwise the connection is assembled from the individual
 * DB_* variables, which makes the database name explicit and lets
 * docker-compose reuse the same values.
 */
function buildDatabaseUrl(): string {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL
  }

  const host = process.env.DB_HOST || 'localhost'
  const port = process.env.DB_PORT || '5432'
  const username = process.env.DB_USERNAME || 'postgres'
  const password = process.env.DB_PASSWORD || 'postgres'
  const database = process.env.DB_NAME || 'sms'

  return (
    `postgresql://${encodeURIComponent(username)}:` +
    `${encodeURIComponent(password)}@${host}:${port}/${database}`
  )
}

/**
 * `false` / `0` disables TLS for local Postgres; `unverified` is an explicit
 * escape hatch for self-signed hosted databases. Everything else verifies the
 * certificate chain, which is the safe default.
 */
function positiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback
}

/**
 * Hosted Postgres limits concurrent connections. Keep a bounded pool so a
 * traffic spike queues briefly instead of exhausting the database.
 */
function databasePoolOptions() {
  return {
    max: positiveInt(process.env.DB_POOL_MAX, 10),
    idleTimeoutMillis: positiveInt(process.env.DB_POOL_IDLE_MS, 10_000),
    connectionTimeoutMillis: positiveInt(
      process.env.DB_POOL_CONNECT_TIMEOUT_MS,
      5_000,
    ),
  }
}

function databaseSslOption(): false | { rejectUnauthorized: boolean } {
  const mode = (process.env.DB_SSL ?? 'true').trim().toLowerCase()

  if (mode === 'false' || mode === '0') {
    return false
  }

  return { rejectUnauthorized: mode !== 'unverified' }
}

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
    }),

    // Coarse global ceiling (120 requests / minute / IP). Sensitive routes
    // override this with a stricter @Throttle() decorator.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),

    // Database connection
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: buildDatabaseUrl(),
      autoLoadEntities: true,

      // Never run schema synchronization implicitly in production.
      synchronize:
        process.env.DB_SYNCHRONIZE === 'true' ||
        (process.env.DB_SYNCHRONIZE !== 'false' &&
          process.env.NODE_ENV !== 'production'),

      ssl: databaseSslOption(),
      extra: databasePoolOptions(),

      logging: process.env.DB_LOGGING === 'true',
      retryAttempts: 10,
      retryDelay: 3000,
    }),

    // Feature modules
    AuthModule,
    UsersModule,
    StudentsModule,
    TeachersModule,
    SubjectsModule,
    ScoresModule,
    SemestersModule,
    ReportsModule,
    TeacherSubjectsModule,
    ClassesModule,
    AttendanceModule,
    SettingsModule,
    AnnouncementsModule,
    ScheduleModule,
    MaintenanceModule,
    ElearningModule,
    NotificationsModule,
    QaModule,
    StudentSpinModule,
  ],

  controllers: [AppController],

  providers: [
    AppService,

    // Throttling runs before auth so flood requests are cheap to reject.
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    // Authentication and authorization are enforced globally. Routes that
    // should stay open opt out with the @Public() decorator.
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule {}

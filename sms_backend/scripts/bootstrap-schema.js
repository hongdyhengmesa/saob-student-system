/**
 * One-time schema bootstrap for hosted Postgres.
 *
 * Production uses DB_SYNCHRONIZE=false so normal deploys never alter tables.
 * This script creates the initial schema only when the users table is missing,
 * then exits. Render runs it from preDeployCommand before the web service starts.
 */
require('reflect-metadata')

const fs = require('fs')
const path = require('path')
const { Client } = require('pg')

function sslOption() {
  const mode = (process.env.DB_SSL ?? 'true').trim().toLowerCase()
  if (mode === 'false' || mode === '0') return false
  return { rejectUnauthorized: mode !== 'unverified' }
}

async function usersTableExists() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: sslOption(),
  })

  try {
    await client.connect()
    const result = await client.query(
      `SELECT 1
         FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name = 'users'
        LIMIT 1`,
    )
    return result.rowCount > 0
  } finally {
    await client.end()
  }
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required to bootstrap the schema')
  }

  const compiledModule = path.join(__dirname, '..', 'dist', 'app.module.js')
  if (!fs.existsSync(compiledModule)) {
    throw new Error('dist/app.module.js is missing; run npm run build first')
  }

  if (await usersTableExists()) {
    console.log('Schema already present; skipping bootstrap.')
    return
  }

  // The application config reads this at startup. Setting it here keeps the
  // normal Render environment at DB_SYNCHRONIZE=false.
  process.env.DB_SYNCHRONIZE = 'true'

  const { NestFactory } = require('@nestjs/core')
  const { AppModule } = require(compiledModule)

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  })

  try {
    console.log('Initial schema created.')
  } finally {
    await app.close()
  }
}

main().catch((error) => {
  console.error('Schema bootstrap failed:', error.message)
  process.exitCode = 1
})

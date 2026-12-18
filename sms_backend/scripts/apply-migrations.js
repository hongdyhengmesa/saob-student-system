/**
 * Apply the plain SQL migrations in migrations/ (for example, performance
 * indexes) safely on every deploy. Every file is written to be idempotent.
 */
const fs = require('fs')
const path = require('path')
const { Client } = require('pg')

function sslOption() {
  const mode = (process.env.DB_SSL ?? 'true').trim().toLowerCase()
  if (mode === 'false' || mode === '0') return false
  return { rejectUnauthorized: mode !== 'unverified' }
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required to apply migrations')
  }

  const migrationsDir = path.join(__dirname, '..', 'migrations')
  const files = fs
    .readdirSync(migrationsDir)
    .filter((name) => name.endsWith('.sql'))
    .sort()

  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: sslOption(),
  })

  try {
    await client.connect()

    for (const file of files) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8')
      if (!sql.trim()) continue
      await client.query(sql)
      console.log(`Applied ${file}`)
    }
  } finally {
    await client.end()
  }
}

main().catch((error) => {
  console.error('Migration failed:', error.message)
  process.exitCode = 1
})

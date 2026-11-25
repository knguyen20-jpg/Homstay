import pg from 'pg'
import { env } from './env.js'

const { Pool } = pg

const poolConfig = env.databaseUrl
  ? {
      connectionString: env.databaseUrl,
      ssl: env.db.ssl ? { rejectUnauthorized: false } : false,
    }
  : {
      host: env.db.host,
      port: env.db.port,
      database: env.db.database,
      user: env.db.user,
      password: env.db.password,
      ssl: env.db.ssl ? { rejectUnauthorized: false } : false,
    }

export const pool = new Pool({
  ...poolConfig,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
})

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err.message)
})

/**
 * Execute a parameterized query on the shared pool.
 */
export const query = (text, params = []) => pool.query(text, params)

/**
 * Run a callback inside a PostgreSQL transaction with automatic commit/rollback.
 */
export async function withTransaction(callback) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await callback(client)
    await client.query('COMMIT')
    return result
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}

/**
 * Verify PostgreSQL connectivity for health checks and startup diagnostics.
 */
export async function checkDatabaseConnection() {
  const result = await pool.query('SELECT NOW() AS server_time, current_database() AS database')
  return result.rows[0]
}

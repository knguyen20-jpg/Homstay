import app from './app.js'
import { checkDatabaseConnection, pool } from './config/db.js'
import { env } from './config/env.js'

let server

async function start() {
  try {
    const dbInfo = await checkDatabaseConnection()
    console.log(`PostgreSQL connected (${dbInfo.database})`)
  } catch (err) {
    console.warn(`PostgreSQL connection warning on startup: ${err.message}`)
  }

  server = app.listen(env.port, env.host, () => {
    console.log(`Server listening on http://${env.host}:${env.port} (${env.nodeEnv})`)
  })
}

async function shutdown(signal) {
  console.log(`${signal} received, shutting down gracefully...`)
  if (server) {
    server.close(async () => {
      await pool.end()
      process.exit(0)
    })
  } else {
    await pool.end()
    process.exit(0)
  }
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

start()

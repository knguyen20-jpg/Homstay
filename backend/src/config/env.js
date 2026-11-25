import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../../.env') })

const parseCorsOrigins = (value) => {
  if (!value) return ['http://localhost:5173']
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
}

export const env = {
  host: process.env.HOST || '0.0.0.0',
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL || '',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME || 'homestay_db',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD ?? '',
    ssl: process.env.DB_SSL === 'true',
  },
  jwt: {
    secret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'dev_only_fallback_secret_change_me'),
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  corsOrigins: parseCorsOrigins(process.env.CORS_ORIGIN),
}

if (env.nodeEnv === 'production' && !env.jwt.secret) {
  throw new Error('JWT_SECRET must be set in production environment')
}

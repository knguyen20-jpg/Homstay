import crypto from 'node:crypto'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'

// In-memory blacklist for explicitly logged-out JWTs until their natural expiration.
const revokedTokens = new Map()

function pruneRevokedTokens() {
  const now = Math.floor(Date.now() / 1000)
  for (const [jti, exp] of revokedTokens.entries()) {
    if (exp <= now) {
      revokedTokens.delete(jti)
    }
  }
}

/**
 * Sign an access JWT with a unique jti so logout can revoke it immediately.
 */
export function signAccessToken(user) {
  const jti = crypto.randomUUID()
  return jwt.sign(
    {
      sub: user.user_id,
      email: user.email,
      role: user.role,
      jti,
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn },
  )
}

/**
 * Verify JWT signature and ensure it has not been revoked via logout.
 */
export function verifyAccessToken(token) {
  const payload = jwt.verify(token, env.jwt.secret)
  if (payload.jti && revokedTokens.has(payload.jti)) {
    const err = new Error('Token đã bị thu hồi')
    err.name = 'JsonWebTokenError'
    throw err
  }
  return payload
}

/**
 * Revoke a token until its exp timestamp.
 */
export function revokeToken(payload) {
  if (!payload?.jti) return
  pruneRevokedTokens()
  const exp = payload.exp || Math.floor(Date.now() / 1000) + 7 * 24 * 3600
  revokedTokens.set(payload.jti, exp)
}

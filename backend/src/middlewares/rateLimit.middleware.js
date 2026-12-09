import { AppError } from '../utils/errors.js'

/**
 * Create a simple in-memory fixed-window rate limiter per client IP.
 */
export function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 20, message = 'Quá nhiều yêu cầu, vui lòng thử lại sau.' } = {}) {
  const hits = new Map()

  const timer = setInterval(() => {
    const now = Date.now()
    for (const [key, entry] of hits.entries()) {
      if (entry.resetAt <= now) hits.delete(key)
    }
  }, windowMs)
  timer.unref()

  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || 'unknown'
    const now = Date.now()
    const current = hits.get(key)

    if (!current || current.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs })
      return next()
    }

    if (current.count >= max) {
      const retrySeconds = Math.ceil((current.resetAt - now) / 1000)
      res.set('Retry-After', String(retrySeconds))
      return next(new AppError(message, 429))
    }

    current.count += 1
    next()
  }
}

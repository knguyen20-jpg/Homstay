import { AppError } from '../utils/errors.js'
import { verifyAccessToken } from '../utils/jwt.js'
import * as userModel from '../models/user.model.js'

function extractBearerToken(req) {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null
  return authHeader.slice(7).trim()
}

/**
 * Require a valid JWT and an active user record in the database.
 */
export async function authenticate(req, res, next) {
  try {
    const token = extractBearerToken(req)
    if (!token) {
      return next(new AppError('Vui lòng đăng nhập để tiếp tục.', 401))
    }

    const payload = verifyAccessToken(token)
    const user = await userModel.findById(payload.sub)

    if (!user) {
      return next(new AppError('Tài khoản không còn tồn tại.', 401))
    }
    if (user.status !== 'active') {
      return next(new AppError('Tài khoản của bạn đang bị khóa.', 403))
    }

    req.user = user
    req.authPayload = payload
    next()
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.', 401))
    }
    if (err.name === 'JsonWebTokenError') {
      return next(new AppError('Token xác thực không hợp lệ.', 401))
    }
    next(err)
  }
}

/**
 * Attach req.user if a valid Bearer token is present; otherwise continue as anonymous.
 */
export async function optionalAuthenticate(req, res, next) {
  const token = extractBearerToken(req)
  if (!token) {
    req.user = null
    return next()
  }
  try {
    const payload = verifyAccessToken(token)
    const user = await userModel.findById(payload.sub)
    req.user = user && user.status === 'active' ? user : null
    req.authPayload = req.user ? payload : null
  } catch {
    req.user = null
  }
  next()
}

/**
 * Restrict route access to users holding one of the allowed roles.
 */
export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Vui lòng đăng nhập để tiếp tục.', 401))
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('Bạn không có quyền thực hiện thao tác này.', 403))
    }
    next()
  }
}

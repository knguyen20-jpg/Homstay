import { env } from '../config/env.js'
import { AppError, mapPgError } from '../utils/errors.js'

export function notFoundHandler(req, res, next) {
  next(new AppError(`Không tìm thấy đường dẫn ${req.method} ${req.originalUrl}`, 404))
}

export function errorHandler(err, req, res, next) {
  const mapped = mapPgError(err)

  if (mapped instanceof SyntaxError && mapped.status === 400 && 'body' in mapped) {
    return res.status(400).json({
      success: false,
      message: 'Dữ liệu JSON không hợp lệ.',
    })
  }

  const statusCode = mapped.statusCode || 500
  const message =
    statusCode >= 500 && env.nodeEnv === 'production'
      ? 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.'
      : mapped.message || 'Đã xảy ra lỗi hệ thống.'

  if (statusCode >= 500) {
    console.error(`[ERROR ${statusCode}] ${req.method} ${req.originalUrl}:`, mapped)
  }

  const payload = {
    success: false,
    message,
  }

  if (mapped.details) {
    payload.details = mapped.details
  }

  res.status(statusCode).json(payload)
}

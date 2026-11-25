/**
 * Application error with HTTP status code and optional validation details.
 */
export class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.details = details
    this.isOperational = true
  }
}

/**
 * Wrap an async Express route/controller handler to forward errors to middleware.
 */
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next)
}

/**
 * Map known PostgreSQL error codes into safe, user-friendly AppError instances.
 */
export function mapPgError(err) {
  if (!err || !err.code) return err

  switch (err.code) {
    case '23505':
      return new AppError('Dữ liệu đã tồn tại trong hệ thống.', 409)
    case '23P01':
      return new AppError('Phòng đã được đặt trong khoảng thời gian này.', 409)
    case '23503':
      return new AppError('Dữ liệu tham chiếu không tồn tại hoặc đang được sử dụng.', 400)
    case '23514':
      return new AppError('Dữ liệu vi phạm ràng buộc hợp lệ của hệ thống.', 400)
    case '22P02':
      return new AppError('Định dạng tham số không hợp lệ.', 400)
    case 'P0001':
      return new AppError(err.message || 'Yêu cầu không hợp lệ.', 400)
    default:
      return err
  }
}

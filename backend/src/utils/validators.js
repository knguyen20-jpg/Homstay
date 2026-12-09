import { AppError } from './errors.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^[0-9+\s()-]{8,20}$/
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export function requirePositiveInt(value, fieldName = 'id') {
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new AppError(`${fieldName} phải là số nguyên dương.`, 400)
  }
  return parsed
}

export function requireNonEmptyString(value, fieldName, { min = 1, max = 500 } = {}) {
  if (typeof value !== 'string') {
    throw new AppError(`${fieldName} không hợp lệ.`, 400)
  }
  const trimmed = value.trim()
  if (trimmed.length < min || trimmed.length > max) {
    throw new AppError(`${fieldName} phải dài từ ${min} đến ${max} ký tự.`, 400)
  }
  return trimmed
}

export function validateEmail(email) {
  if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
    throw new AppError('Email không hợp lệ.', 400)
  }
  return email.trim().toLowerCase()
}

export function validatePassword(password, fieldName = 'Mật khẩu') {
  if (typeof password !== 'string' || password.length < 6 || password.length > 100) {
    throw new AppError(`${fieldName} phải có từ 6 đến 100 ký tự.`, 400)
  }
  return password
}

export function validateOptionalPhone(phone) {
  if (phone === undefined || phone === null || phone === '') return null
  if (typeof phone !== 'string' || !PHONE_RE.test(phone.trim())) {
    throw new AppError('Số điện thoại không hợp lệ.', 400)
  }
  return phone.trim()
}

export function validateDateString(value, fieldName = 'Ngày') {
  if (typeof value !== 'string' || !DATE_RE.test(value)) {
    throw new AppError(`${fieldName} phải theo định dạng YYYY-MM-DD.`, 400)
  }
  const date = new Date(`${value}T00:00:00Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new AppError(`${fieldName} không tồn tại.`, 400)
  }
  return value
}

export function todayIsoDate() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function validateOptionalImageUrl(url) {
  if (url === undefined || url === null || url === '') return null
  if (typeof url !== 'string') {
    throw new AppError('Link ảnh không hợp lệ.', 400)
  }
  const trimmed = url.trim()
  if (!trimmed) return null
  if (trimmed.length > 1000 || !/^https?:\/\/\S+$/i.test(trimmed)) {
    throw new AppError('Link ảnh phải bắt đầu bằng http:// hoặc https://.', 400)
  }
  return trimmed
}

export function validateDateRange(checkIn, checkOut, { allowPast = true } = {}) {
  const start = validateDateString(checkIn, 'Ngày nhận phòng')
  const end = validateDateString(checkOut, 'Ngày trả phòng')
  if (!allowPast && start < todayIsoDate()) {
    throw new AppError('Ngày nhận phòng không được ở trong quá khứ.', 400)
  }
  if (end <= start) {
    throw new AppError('Ngày trả phòng phải sau ngày nhận phòng.', 400)
  }
  const nights = Math.round((new Date(`${end}T00:00:00Z`) - new Date(`${start}T00:00:00Z`)) / 86400000)
  return { checkIn: start, checkOut: end, nights }
}

export function validateEnum(value, allowed, fieldName) {
  if (!allowed.includes(value)) {
    throw new AppError(`${fieldName} chỉ chấp nhận: ${allowed.join(', ')}.`, 400)
  }
  return value
}

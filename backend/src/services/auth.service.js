import crypto from 'node:crypto'
import bcrypt from 'bcrypt'
import * as userModel from '../models/user.model.js'
import { AppError } from '../utils/errors.js'
import { revokeToken, signAccessToken } from '../utils/jwt.js'
import {
  requireNonEmptyString,
  validateEmail,
  validateOptionalPhone,
  validatePassword,
} from '../utils/validators.js'

const BCRYPT_ROUNDS = 10
const RESET_TTL_MS = 10 * 60 * 1000
const resetCodes = new Map()

function normalizePhoneDigits(value) {
  return String(value || '').replace(/\D/g, '')
}

function pruneExpiredResetCodes() {
  const now = Date.now()
  for (const [key, entry] of resetCodes.entries()) {
    if (entry.expiresAt <= now) resetCodes.delete(key)
  }
}

function stripPassword(user) {
  const { password, ...safeUser } = user
  return safeUser
}

export async function register({ fullName, email, phone, password }) {
  const cleanName = requireNonEmptyString(fullName, 'Họ và tên', { min: 2, max: 120 })
  const cleanEmail = validateEmail(email)
  const cleanPhone = validateOptionalPhone(phone)
  validatePassword(password)

  const existing = await userModel.findByEmailWithPassword(cleanEmail)
  if (existing) {
    throw new AppError('Email này đã được đăng ký.', 409)
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
  const user = await userModel.create({
    email: cleanEmail,
    passwordHash,
    fullName: cleanName,
    phone: cleanPhone,
    role: 'customer',
  })

  const token = signAccessToken(user)
  return { user, token }
}

export async function login({ email, password }) {
  const cleanEmail = validateEmail(email)
  if (typeof password !== 'string' || password.length === 0) {
    throw new AppError('Vui lòng nhập mật khẩu.', 400)
  }

  const user = await userModel.findByEmailWithPassword(cleanEmail)
  if (!user) {
    throw new AppError('Email hoặc mật khẩu không đúng.', 401)
  }

  if (user.status !== 'active') {
    throw new AppError('Tài khoản của bạn đã bị khóa.', 403)
  }

  const isBcryptHash = typeof user.password === 'string' && user.password.startsWith('$2')
  const passwordMatches = isBcryptHash ? await bcrypt.compare(password, user.password) : false

  if (!passwordMatches) {
    throw new AppError('Email hoặc mật khẩu không đúng.', 401)
  }

  const safeUser = stripPassword(user)
  const token = signAccessToken(safeUser)
  return { user: safeUser, token }
}

export function logout(authPayload) {
  revokeToken(authPayload)
}

export async function requestPasswordReset({ email, phone }) {
  const cleanEmail = validateEmail(email)
  const cleanPhone = requireNonEmptyString(phone, 'Số điện thoại đã đăng ký', { min: 6, max: 20 })

  const user = await userModel.findByEmailWithPassword(cleanEmail)
  if (!user || user.status !== 'active') {
    throw new AppError('Email hoặc số điện thoại đăng ký không khớp.', 400)
  }
  if (!user.phone) {
    throw new AppError(
      'Tài khoản này chưa có số điện thoại đăng ký, vui lòng liên hệ quản trị viên.',
      400,
    )
  }
  if (normalizePhoneDigits(cleanPhone) !== normalizePhoneDigits(user.phone)) {
    throw new AppError('Email hoặc số điện thoại đăng ký không khớp.', 400)
  }

  pruneExpiredResetCodes()
  const code = crypto.randomInt(100000, 1000000).toString()
  resetCodes.set(cleanEmail.toLowerCase(), {
    code,
    userId: user.user_id,
    expiresAt: Date.now() + RESET_TTL_MS,
    attempts: 0,
  })

  return {
    email: user.email,
    resetCode: code,
    expiresInMinutes: 10,
  }
}

export async function resetPassword({ email, code, newPassword }) {
  const cleanEmail = validateEmail(email)
  const cleanCode = requireNonEmptyString(code, 'Mã xác nhận', { min: 4, max: 12 })
  validatePassword(newPassword)

  pruneExpiredResetCodes()
  const key = cleanEmail.toLowerCase()
  const entry = resetCodes.get(key)
  if (!entry || entry.expiresAt <= Date.now()) {
    resetCodes.delete(key)
    throw new AppError('Mã xác nhận đã hết hạn hoặc không tồn tại.', 400)
  }

  if (entry.code !== cleanCode) {
    entry.attempts += 1
    if (entry.attempts >= 5) {
      resetCodes.delete(key)
      throw new AppError('Bạn đã nhập sai mã quá nhiều lần, vui lòng yêu cầu mã mới.', 400)
    }
    throw new AppError('Mã xác nhận không chính xác.', 400)
  }

  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS)
  await userModel.updatePassword(entry.userId, passwordHash)
  resetCodes.delete(key)

  return { email: cleanEmail }
}

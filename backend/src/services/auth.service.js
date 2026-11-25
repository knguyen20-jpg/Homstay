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

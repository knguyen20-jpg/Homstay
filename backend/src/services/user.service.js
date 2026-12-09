import bcrypt from 'bcrypt'
import * as userModel from '../models/user.model.js'
import { AppError } from '../utils/errors.js'
import {
  requireNonEmptyString,
  requirePositiveInt,
  validateEmail,
  validateEnum,
  validateOptionalPhone,
  validatePassword,
} from '../utils/validators.js'

const BCRYPT_ROUNDS = 10
const ALLOWED_ROLES = ['customer', 'staff', 'admin']
const ALLOWED_STATUSES = ['active', 'banned']

export async function updateMyProfile(userId, { fullName, phone }) {
  const cleanName = fullName !== undefined
    ? requireNonEmptyString(fullName, 'Họ và tên', { min: 2, max: 120 })
    : null
  const cleanPhone = validateOptionalPhone(phone)

  const updated = await userModel.updateProfile(userId, {
    fullName: cleanName,
    phone: cleanPhone,
  })
  if (!updated) {
    throw new AppError('Không tìm thấy người dùng.', 404)
  }
  return updated
}

export async function changeMyPassword(userId, { currentPassword, newPassword }) {
  if (typeof currentPassword !== 'string' || !currentPassword) {
    throw new AppError('Vui lòng nhập mật khẩu hiện tại.', 400)
  }
  validatePassword(newPassword, 'Mật khẩu mới')

  const hash = await userModel.findPasswordHashById(userId)
  if (!hash) {
    throw new AppError('Không tìm thấy người dùng.', 404)
  }

  const isMatch = hash.startsWith('$2') && (await bcrypt.compare(currentPassword, hash))
  if (!isMatch) {
    throw new AppError('Mật khẩu hiện tại không đúng.', 400)
  }

  const nextHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS)
  await userModel.updatePassword(userId, nextHash)
}

export async function listUsers(filters = {}) {
  if (filters.role) validateEnum(filters.role, ALLOWED_ROLES, 'Vai trò')
  if (filters.status) validateEnum(filters.status, ALLOWED_STATUSES, 'Trạng thái')
  return userModel.findAll(filters)
}

export async function getUserById(userId) {
  const id = requirePositiveInt(userId, 'userId')
  const user = await userModel.findById(id)
  if (!user) throw new AppError('Không tìm thấy người dùng.', 404)
  return user
}

export async function updateUserByAdmin(targetUserId, actorUserId, { fullName, email, phone, role, status, password }) {
  const id = requirePositiveInt(targetUserId, 'userId')
  const existing = await userModel.findById(id)
  if (!existing) throw new AppError('Không tìm thấy người dùng.', 404)

  const cleanName = fullName !== undefined
    ? requireNonEmptyString(fullName, 'Họ và tên', { min: 2, max: 120 })
    : null

  let cleanEmail = null
  if (email !== undefined) {
    cleanEmail = validateEmail(email)
    if (cleanEmail !== existing.email.toLowerCase()) {
      const dup = await userModel.findByEmailWithPassword(cleanEmail)
      if (dup && dup.user_id !== id) {
        throw new AppError('Email này đã được sử dụng bởi tài khoản khác.', 409)
      }
    }
  }

  const nextPhone = phone !== undefined ? validateOptionalPhone(phone) : existing.phone
  if (role !== undefined) validateEnum(role, ALLOWED_ROLES, 'Vai trò')
  if (status !== undefined) validateEnum(status, ALLOWED_STATUSES, 'Trạng thái')

  if (id === actorUserId && status === 'banned') {
    throw new AppError('Không thể tự khóa tài khoản đang đăng nhập.', 400)
  }

  let passwordHash = null
  if (password !== undefined && password !== '') {
    validatePassword(password)
    passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
  }

  return userModel.updateByAdmin(id, {
    fullName: cleanName,
    email: cleanEmail,
    phone: nextPhone,
    role,
    status,
    passwordHash,
  })
}

export async function deleteUserByAdmin(targetUserId, actorUserId) {
  const id = requirePositiveInt(targetUserId, 'userId')
  if (id === actorUserId) {
    throw new AppError('Không thể tự xóa tài khoản đang đăng nhập.', 400)
  }
  const existing = await userModel.findById(id)
  if (!existing) throw new AppError('Không tìm thấy người dùng.', 404)

  try {
    await userModel.remove(id)
  } catch (err) {
    if (err.code === '23503') {
      throw new AppError(
        'Không thể xóa người dùng đang có đơn đặt phòng hoặc sở hữu homestay; bạn có thể chuyển trạng thái sang "banned".',
        400,
      )
    }
    throw err
  }
}

export async function createUserByAdmin({ fullName, email, phone, password, role = 'staff', status = 'active' }) {
  if (role !== undefined && role !== 'staff') {
    throw new AppError('Quản trị viên chỉ được tạo tài khoản nhân viên (staff).', 400)
  }
  const cleanName = requireNonEmptyString(fullName, 'Họ và tên', { min: 2, max: 120 })
  const cleanEmail = validateEmail(email)
  const cleanPhone = validateOptionalPhone(phone)
  validatePassword(password)
  const cleanStatus = validateEnum(status, ALLOWED_STATUSES, 'Trạng thái')

  const existing = await userModel.findByEmailWithPassword(cleanEmail)
  if (existing) {
    throw new AppError('Email này đã tồn tại trong hệ thống.', 409)
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
  return userModel.create({
    email: cleanEmail,
    passwordHash,
    fullName: cleanName,
    phone: cleanPhone,
    role: 'staff',
    status: cleanStatus,
  })
}

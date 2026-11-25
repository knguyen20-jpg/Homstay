import bcrypt from 'bcrypt'
import * as userModel from '../models/user.model.js'
import { AppError } from '../utils/errors.js'
import {
  requireNonEmptyString,
  requirePositiveInt,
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

export async function updateUserByAdmin(targetUserId, actorUserId, { role, status }) {
  const id = requirePositiveInt(targetUserId, 'userId')
  if (role !== undefined) validateEnum(role, ALLOWED_ROLES, 'Vai trò')
  if (status !== undefined) validateEnum(status, ALLOWED_STATUSES, 'Trạng thái')

  if (id === actorUserId && status === 'banned') {
    throw new AppError('Không thể tự khóa tài khoản đang đăng nhập.', 400)
  }

  const updated = await userModel.updateByAdmin(id, { role, status })
  if (!updated) throw new AppError('Không tìm thấy người dùng.', 404)
  return updated
}

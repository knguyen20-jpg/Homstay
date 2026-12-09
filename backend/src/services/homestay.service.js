import * as homestayModel from '../models/homestay.model.js'
import * as roomModel from '../models/room.model.js'
import * as userModel from '../models/user.model.js'
import { AppError } from '../utils/errors.js'
import { requireNonEmptyString, requirePositiveInt, validateEnum, validateOptionalImageUrl } from '../utils/validators.js'

const HOMESTAY_STATUSES = ['active', 'inactive']

export async function listHomestays(queryParams = {}, currentUser = null) {
  const isPrivileged = currentUser && (currentUser.role === 'admin' || currentUser.role === 'staff')
  const includeInactive = isPrivileged && queryParams.includeInactive === 'true'
  const staffId =
    currentUser?.role === 'staff' && queryParams.assignedOnly === 'true'
      ? currentUser.user_id
      : undefined
  return homestayModel.findAll({
    city: queryParams.city,
    search: queryParams.search,
    status: isPrivileged ? queryParams.status : undefined,
    ownerId: queryParams.ownerId ? requirePositiveInt(queryParams.ownerId, 'ownerId') : undefined,
    staffId,
    includeInactive,
  })
}

export async function getHomestayDetail(homestayId) {
  const id = requirePositiveInt(homestayId, 'homestayId')
  const homestay = await homestayModel.findById(id)
  if (!homestay) {
    throw new AppError('Không tìm thấy homestay.', 404)
  }
  const rooms = await roomModel.findAll({ homestayId: id, includeInactiveHomestays: true })
  return { ...homestay, rooms }
}

export async function createHomestay(actorUser, payload) {
  const name = requireNonEmptyString(payload.name, 'Tên homestay', { min: 2, max: 150 })
  const address = requireNonEmptyString(payload.address, 'Địa chỉ', { min: 2, max: 255 })
  const city = requireNonEmptyString(payload.city, 'Thành phố', { min: 2, max: 100 })
  const district = payload.district ? String(payload.district).trim() : null
  const description = payload.description ? String(payload.description).trim() : null
  const imageUrl = validateOptionalImageUrl(payload.imageUrl)
  const status = payload.status ? validateEnum(payload.status, HOMESTAY_STATUSES, 'Trạng thái') : 'active'

  const ownerId = payload.ownerId ? requirePositiveInt(payload.ownerId, 'ownerId') : actorUser.user_id
  const owner = await userModel.findById(ownerId)
  if (!owner) {
    throw new AppError('Chủ sở hữu không tồn tại.', 404)
  }

  return homestayModel.create({ ownerId, name, address, city, district, description, imageUrl, status })
}

export async function updateHomestay(homestayId, payload) {
  const id = requirePositiveInt(homestayId, 'homestayId')
  const existing = await homestayModel.findById(id)
  if (!existing) throw new AppError('Không tìm thấy homestay.', 404)

  const hasImageUrl = payload.imageUrl !== undefined
  const data = {
    name: payload.name !== undefined ? requireNonEmptyString(payload.name, 'Tên homestay', { min: 2, max: 150 }) : undefined,
    address: payload.address !== undefined ? requireNonEmptyString(payload.address, 'Địa chỉ', { min: 2, max: 255 }) : undefined,
    city: payload.city !== undefined ? requireNonEmptyString(payload.city, 'Thành phố', { min: 2, max: 100 }) : undefined,
    district: payload.district !== undefined ? (payload.district ? String(payload.district).trim() : null) : undefined,
    description: payload.description !== undefined ? (payload.description ? String(payload.description).trim() : null) : undefined,
    hasImageUrl,
    imageUrl: hasImageUrl ? validateOptionalImageUrl(payload.imageUrl) : undefined,
    status: payload.status !== undefined ? validateEnum(payload.status, HOMESTAY_STATUSES, 'Trạng thái') : undefined,
  }

  return homestayModel.update(id, data)
}

export async function deleteHomestay(homestayId) {
  const id = requirePositiveInt(homestayId, 'homestayId')
  const deleted = await homestayModel.remove(id)
  if (!deleted) throw new AppError('Không tìm thấy homestay.', 404)
}

export async function assignStaff({ staffId, homestayId }) {
  const sId = requirePositiveInt(staffId, 'staffId')
  const hId = requirePositiveInt(homestayId, 'homestayId')

  const staff = await userModel.findById(sId)
  if (!staff || staff.role !== 'staff') {
    throw new AppError('Người dùng được phân công phải có vai trò staff.', 400)
  }
  const homestay = await homestayModel.findById(hId)
  if (!homestay) {
    throw new AppError('Homestay không tồn tại.', 404)
  }

  return homestayModel.assignStaff({ staffId: sId, homestayId: hId })
}

export async function unassignStaff({ staffId, homestayId }) {
  const sId = requirePositiveInt(staffId, 'staffId')
  const hId = requirePositiveInt(homestayId, 'homestayId')
  const removed = await homestayModel.unassignStaff({ staffId: sId, homestayId: hId })
  if (!removed) throw new AppError('Không tìm thấy phân công nhân viên này.', 404)
}

export async function listStaffAssignments(homestayId = null) {
  const hId = homestayId ? requirePositiveInt(homestayId, 'homestayId') : null
  return homestayModel.listStaffAssignments(hId)
}

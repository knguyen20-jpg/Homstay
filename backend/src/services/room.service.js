import * as homestayModel from '../models/homestay.model.js'
import * as roomModel from '../models/room.model.js'
import { AppError } from '../utils/errors.js'
import {
  requireNonEmptyString,
  requirePositiveInt,
  validateDateRange,
  validateEnum,
  validateOptionalImageUrl,
} from '../utils/validators.js'

const ROOM_STATUSES = ['available', 'booked', 'occupied', 'maintenance']
const MANUAL_ROOM_STATUSES = ['available', 'maintenance']

function parsePositiveIntList(raw, fieldName) {
  if (!raw) return undefined
  const parts = Array.isArray(raw) ? raw : String(raw).split(',')
  const ids = parts
    .map((v) => String(v).trim())
    .filter(Boolean)
    .map((v) => requirePositiveInt(v, fieldName))
  return ids.length > 0 ? [...new Set(ids)] : undefined
}

export async function listRooms(queryParams = {}, currentUser = null) {
  let checkIn
  let checkOut
  if (queryParams.checkIn || queryParams.checkOut) {
    if (!queryParams.checkIn || !queryParams.checkOut) {
      throw new AppError('Vui lòng cung cấp cả ngày nhận phòng và ngày trả phòng.', 400)
    }
    const range = validateDateRange(queryParams.checkIn, queryParams.checkOut)
    checkIn = range.checkIn
    checkOut = range.checkOut
  }

  const isPrivileged = currentUser && (currentUser.role === 'admin' || currentUser.role === 'staff')
  const staffId =
    currentUser?.role === 'staff' && queryParams.assignedOnly === 'true'
      ? currentUser.user_id
      : undefined

  return roomModel.findAll({
    homestayId: queryParams.homestayId ? requirePositiveInt(queryParams.homestayId, 'homestayId') : undefined,
    homestayIds: parsePositiveIntList(queryParams.homestayIds, 'homestayIds'),
    roomIds: parsePositiveIntList(queryParams.roomIds, 'roomIds'),
    amenityIds: parsePositiveIntList(queryParams.amenityIds, 'amenityIds'),
    staffId,
    city: queryParams.city,
    type: queryParams.type,
    minPrice: queryParams.minPrice,
    maxPrice: queryParams.maxPrice,
    capacity: queryParams.capacity ? requirePositiveInt(queryParams.capacity, 'capacity') : undefined,
    status: queryParams.status ? validateEnum(queryParams.status, ROOM_STATUSES, 'Trạng thái phòng') : undefined,
    search: queryParams.search,
    checkIn,
    checkOut,
    includeInactiveHomestays: isPrivileged && queryParams.includeInactive === 'true',
  })
}

export async function getRoomDetail(roomId) {
  const id = requirePositiveInt(roomId, 'roomId')
  const room = await roomModel.findById(id)
  if (!room) throw new AppError('Không tìm thấy phòng.', 404)
  return room
}

export async function checkRoomAvailability(roomId, { checkIn, checkOut }) {
  const id = requirePositiveInt(roomId, 'roomId')
  const range = validateDateRange(checkIn, checkOut)
  const result = await roomModel.checkAvailability(id, range.checkIn, range.checkOut)
  if (!result) throw new AppError('Không tìm thấy phòng.', 404)
  return { ...result, ...range }
}

export async function createRoom(actorUser, payload) {
  const homestayId = requirePositiveInt(payload.homestayId, 'homestayId')
  const homestay = await homestayModel.findById(homestayId)
  if (!homestay) throw new AppError('Homestay không tồn tại.', 404)

  if (actorUser.role === 'staff') {
    const assigned = await homestayModel.isStaffAssigned(actorUser.user_id, homestayId)
    if (!assigned) {
      throw new AppError('Bạn chưa được phân công quản lý homestay này.', 403)
    }
  }

  const roomTypeId = requirePositiveInt(payload.roomTypeId, 'roomTypeId')
  const roomName = requireNonEmptyString(payload.roomName, 'Tên phòng', { min: 1, max: 60 })
  const price = Number(payload.price)
  if (!Number.isFinite(price) || price <= 0) {
    throw new AppError('Giá phòng phải lớn hơn 0.', 400)
  }
  const capacity = requirePositiveInt(payload.capacity, 'Sức chứa')
  const imageUrl = validateOptionalImageUrl(payload.imageUrl)
  const status = payload.status ? validateEnum(payload.status, MANUAL_ROOM_STATUSES, 'Trạng thái') : 'available'
  const amenityIds = Array.isArray(payload.amenityIds)
    ? payload.amenityIds.map((id) => requirePositiveInt(id, 'amenityId'))
    : []

  const created = await roomModel.create({
    homestayId,
    roomTypeId,
    roomName,
    price,
    capacity,
    imageUrl,
    status,
    amenityIds,
  })
  return roomModel.findById(created.room_id)
}

export async function updateRoom(actorUser, roomId, payload) {
  const id = requirePositiveInt(roomId, 'roomId')
  const existing = await roomModel.findById(id)
  if (!existing) throw new AppError('Không tìm thấy phòng.', 404)

  if (actorUser.role === 'staff') {
    const assigned = await homestayModel.isStaffAssigned(actorUser.user_id, existing.homestay_id)
    if (!assigned) {
      throw new AppError('Bạn chưa được phân công quản lý homestay này.', 403)
    }
    const forbiddenFields = ['roomTypeId', 'roomName', 'price', 'capacity', 'imageUrl', 'amenityIds']
    if (forbiddenFields.some((key) => payload[key] !== undefined)) {
      throw new AppError('Nhân viên chỉ có quyền cập nhật trạng thái bảo trì của phòng.', 403)
    }
  }

  let price
  if (payload.price !== undefined) {
    price = Number(payload.price)
    if (!Number.isFinite(price) || price <= 0) {
      throw new AppError('Giá phòng phải lớn hơn 0.', 400)
    }
  }

  let nextStatus
  if (payload.status !== undefined) {
    nextStatus = validateEnum(payload.status, MANUAL_ROOM_STATUSES, 'Trạng thái')
    if (existing.status === 'occupied' && nextStatus !== existing.status) {
      throw new AppError(
        'Phòng đang có khách lưu trú, vui lòng xử lý trả phòng ở mục Đơn đặt phòng.',
        400,
      )
    }
  }

  const hasImageUrl = payload.imageUrl !== undefined
  const updated = await roomModel.update(id, {
    roomTypeId: payload.roomTypeId !== undefined ? requirePositiveInt(payload.roomTypeId, 'roomTypeId') : undefined,
    roomName: payload.roomName !== undefined ? requireNonEmptyString(payload.roomName, 'Tên phòng', { min: 1, max: 60 }) : undefined,
    price,
    capacity: payload.capacity !== undefined ? requirePositiveInt(payload.capacity, 'Sức chứa') : undefined,
    hasImageUrl,
    imageUrl: hasImageUrl ? validateOptionalImageUrl(payload.imageUrl) : undefined,
    status: nextStatus,
    amenityIds: Array.isArray(payload.amenityIds)
      ? payload.amenityIds.map((aid) => requirePositiveInt(aid, 'amenityId'))
      : undefined,
  })
  return roomModel.findById(updated.room_id)
}

export async function deleteRoom(roomId) {
  const id = requirePositiveInt(roomId, 'roomId')
  const deleted = await roomModel.remove(id)
  if (!deleted) throw new AppError('Không tìm thấy phòng.', 404)
}

export async function getRoomTypes() {
  return roomModel.getRoomTypes()
}

export async function getAmenities() {
  return roomModel.getAmenities()
}

export async function getBookedDates(roomId) {
  const id = requirePositiveInt(roomId, 'roomId')
  const room = await roomModel.findById(id)
  if (!room) throw new AppError('Không tìm thấy phòng.', 404)
  return roomModel.getBookedDates(id)
}

import * as bookingModel from '../models/booking.model.js'
import * as homestayModel from '../models/homestay.model.js'
import * as paymentModel from '../models/payment.model.js'
import { AppError } from '../utils/errors.js'
import { requirePositiveInt, validateDateRange, validateEnum } from '../utils/validators.js'

const BOOKING_STATUSES = ['pending', 'confirmed', 'checked_in', 'completed', 'cancelled']
const PAYMENT_METHODS = ['cash', 'bank_transfer', 'momo', 'vnpay']
const PAYMENT_STATUSES = ['pending', 'completed', 'refunded', 'failed']

const ALLOWED_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['checked_in', 'cancelled'],
  checked_in: ['completed'],
  completed: [],
  cancelled: [],
}

export async function createBooking(customerId, payload) {
  const { checkIn, checkOut, nights } = validateDateRange(payload.checkIn, payload.checkOut)

  const rawRoomIds = Array.isArray(payload.roomIds)
    ? payload.roomIds
    : payload.roomId !== undefined
      ? [payload.roomId]
      : []

  if (rawRoomIds.length === 0) {
    throw new AppError('Vui lòng chọn ít nhất một phòng để đặt.', 400)
  }

  const roomIds = [...new Set(rawRoomIds.map((id) => requirePositiveInt(id, 'roomId')))]
  const guests = payload.guests !== undefined ? requirePositiveInt(payload.guests, 'Số khách') : null
  const paymentMethod = payload.paymentMethod
    ? validateEnum(payload.paymentMethod, PAYMENT_METHODS, 'Phương thức thanh toán')
    : null

  const bookingId = await bookingModel.createWithTransaction({
    customerId,
    roomIds,
    checkIn,
    checkOut,
    nights,
    guests,
    promotionCode: payload.promotionCode || null,
    paymentMethod,
  })

  return bookingModel.findById(bookingId)
}

export async function getMyBookings(customerId, queryParams = {}) {
  const status = queryParams.status ? validateEnum(queryParams.status, BOOKING_STATUSES, 'Trạng thái') : undefined
  return bookingModel.findByCustomer(customerId, { status })
}

export async function getAllBookings(actorUser, queryParams = {}) {
  const status = queryParams.status ? validateEnum(queryParams.status, BOOKING_STATUSES, 'Trạng thái') : undefined
  const homestayId = queryParams.homestayId ? requirePositiveInt(queryParams.homestayId, 'homestayId') : undefined
  const staffId = actorUser.role === 'staff' ? actorUser.user_id : undefined

  return bookingModel.findAll({ status, homestayId, staffId })
}

export async function getBookingDetail(actorUser, bookingId) {
  const id = requirePositiveInt(bookingId, 'bookingId')
  const booking = await bookingModel.findById(id)
  if (!booking) throw new AppError('Không tìm thấy đơn đặt phòng.', 404)

  if (actorUser.role === 'customer' && booking.customer_id !== actorUser.user_id) {
    throw new AppError('Bạn không có quyền xem đơn đặt phòng này.', 403)
  }
  if (actorUser.role === 'staff') {
    const assigned = await homestayModel.isStaffAssigned(actorUser.user_id, booking.homestay_id)
    if (!assigned && booking.customer_id !== actorUser.user_id) {
      throw new AppError('Bạn không có quyền xem đơn đặt phòng thuộc homestay này.', 403)
    }
  }
  return booking
}

export async function cancelBooking(actorUser, bookingId) {
  const id = requirePositiveInt(bookingId, 'bookingId')
  const booking = await bookingModel.findById(id)
  if (!booking) throw new AppError('Không tìm thấy đơn đặt phòng.', 404)

  if (actorUser.role === 'customer' && booking.customer_id !== actorUser.user_id) {
    throw new AppError('Bạn không có quyền hủy đơn đặt phòng này.', 403)
  }
  if (actorUser.role === 'staff') {
    const assigned = await homestayModel.isStaffAssigned(actorUser.user_id, booking.homestay_id)
    if (!assigned) {
      throw new AppError('Bạn không có quyền hủy đơn đặt phòng này.', 403)
    }
  }

  if (!['pending', 'confirmed'].includes(booking.status)) {
    throw new AppError(`Không thể hủy đơn đang ở trạng thái "${booking.status}".`, 400)
  }

  await bookingModel.updateStatus(id, 'cancelled')
  return bookingModel.findById(id)
}

export async function updateBookingStatus(actorUser, bookingId, status) {
  const id = requirePositiveInt(bookingId, 'bookingId')
  const nextStatus = validateEnum(status, BOOKING_STATUSES, 'Trạng thái đơn')

  const booking = await bookingModel.findById(id)
  if (!booking) throw new AppError('Không tìm thấy đơn đặt phòng.', 404)

  if (actorUser.role === 'staff') {
    const assigned = await homestayModel.isStaffAssigned(actorUser.user_id, booking.homestay_id)
    if (!assigned) {
      throw new AppError('Bạn chưa được phân công quản lý homestay này.', 403)
    }
  }

  const allowed = ALLOWED_TRANSITIONS[booking.status] || []
  if (!allowed.includes(nextStatus)) {
    throw new AppError(
      `Không thể chuyển trạng thái từ "${booking.status}" sang "${nextStatus}".`,
      400,
    )
  }

  await bookingModel.updateStatus(id, nextStatus)
  return bookingModel.findById(id)
}

export async function recordOrUpdatePayment(actorUser, bookingId, { method, status }) {
  const id = requirePositiveInt(bookingId, 'bookingId')
  const booking = await bookingModel.findById(id)
  if (!booking) throw new AppError('Không tìm thấy đơn đặt phòng.', 404)

  if (actorUser.role === 'customer') {
    if (booking.customer_id !== actorUser.user_id) {
      throw new AppError('Bạn không có quyền thanh toán đơn đặt phòng này.', 403)
    }
    if (status && status !== 'pending') {
      throw new AppError('Khách hàng chỉ có thể chọn phương thức thanh toán chờ xác nhận.', 403)
    }
  } else if (actorUser.role === 'staff') {
    const assigned = await homestayModel.isStaffAssigned(actorUser.user_id, booking.homestay_id)
    if (!assigned) {
      throw new AppError('Bạn chưa được phân công quản lý homestay này.', 403)
    }
  }

  const cleanMethod = method ? validateEnum(method, PAYMENT_METHODS, 'Phương thức thanh toán') : undefined
  const cleanStatus = status ? validateEnum(status, PAYMENT_STATUSES, 'Trạng thái thanh toán') : 'pending'

  if (!booking.payment && !cleanMethod) {
    throw new AppError('Vui lòng chọn phương thức thanh toán.', 400)
  }

  await paymentModel.upsertPayment({
    bookingId: id,
    amount: booking.total_price,
    method: cleanMethod || booking.payment?.method,
    status: cleanStatus,
  })

  return bookingModel.findById(id)
}

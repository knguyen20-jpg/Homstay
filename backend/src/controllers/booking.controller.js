import * as bookingService from '../services/booking.service.js'
import { asyncHandler } from '../utils/errors.js'

export const createBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.createBooking(req.user.user_id, req.body)
  res.status(201).json({
    success: true,
    message: 'Đặt phòng thành công.',
    data: booking,
  })
})

export const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await bookingService.getMyBookings(req.user.user_id, req.query)
  res.json({
    success: true,
    data: bookings,
  })
})

export const getAllBookings = asyncHandler(async (req, res) => {
  const bookings = await bookingService.getAllBookings(req.user, req.query)
  res.json({
    success: true,
    data: bookings,
  })
})

export const getBookingDetail = asyncHandler(async (req, res) => {
  const booking = await bookingService.getBookingDetail(req.user, req.params.id)
  res.json({
    success: true,
    data: booking,
  })
})

export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.cancelBooking(req.user, req.params.id)
  res.json({
    success: true,
    message: 'Đã hủy đơn đặt phòng.',
    data: booking,
  })
})

export const updateBookingStatus = asyncHandler(async (req, res) => {
  const booking = await bookingService.updateBookingStatus(req.user, req.params.id, req.body.status)
  res.json({
    success: true,
    message: 'Cập nhật trạng thái đơn đặt phòng thành công.',
    data: booking,
  })
})

export const updateBookingPayment = asyncHandler(async (req, res) => {
  const booking = await bookingService.recordOrUpdatePayment(req.user, req.params.id, req.body)
  res.json({
    success: true,
    message: 'Cập nhật thanh toán thành công.',
    data: booking,
  })
})

export const addBookingServices = asyncHandler(async (req, res) => {
  const booking = await bookingService.addBookingServices(req.user, req.params.id, req.body)
  res.json({
    success: true,
    message: 'Đã thêm dịch vụ vào đơn đặt phòng.',
    data: booking,
  })
})

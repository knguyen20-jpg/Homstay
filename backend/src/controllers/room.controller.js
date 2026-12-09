import * as roomService from '../services/room.service.js'
import { asyncHandler } from '../utils/errors.js'

export const listRooms = asyncHandler(async (req, res) => {
  const rooms = await roomService.listRooms(req.query, req.user)
  res.json({
    success: true,
    data: rooms,
  })
})

export const getRoomDetail = asyncHandler(async (req, res) => {
  const room = await roomService.getRoomDetail(req.params.id)
  res.json({
    success: true,
    data: room,
  })
})

export const checkAvailability = asyncHandler(async (req, res) => {
  const result = await roomService.checkRoomAvailability(req.params.id, req.query)
  res.json({
    success: true,
    data: result,
  })
})

export const createRoom = asyncHandler(async (req, res) => {
  const room = await roomService.createRoom(req.user, req.body)
  res.status(201).json({
    success: true,
    message: 'Tạo phòng thành công.',
    data: room,
  })
})

export const updateRoom = asyncHandler(async (req, res) => {
  const room = await roomService.updateRoom(req.user, req.params.id, req.body)
  res.json({
    success: true,
    message: 'Cập nhật phòng thành công.',
    data: room,
  })
})

export const deleteRoom = asyncHandler(async (req, res) => {
  await roomService.deleteRoom(req.params.id)
  res.json({
    success: true,
    message: 'Đã xóa phòng.',
  })
})

export const getRoomTypes = asyncHandler(async (req, res) => {
  const types = await roomService.getRoomTypes()
  res.json({
    success: true,
    data: types,
  })
})

export const getAmenities = asyncHandler(async (req, res) => {
  const amenities = await roomService.getAmenities()
  res.json({
    success: true,
    data: amenities,
  })
})

export const getBookedDates = asyncHandler(async (req, res) => {
  const dates = await roomService.getBookedDates(req.params.id)
  res.json({
    success: true,
    data: dates,
  })
})

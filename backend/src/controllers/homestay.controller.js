import * as homestayService from '../services/homestay.service.js'
import { asyncHandler } from '../utils/errors.js'

export const listHomestays = asyncHandler(async (req, res) => {
  const homestays = await homestayService.listHomestays(req.query, req.user)
  res.json({
    success: true,
    data: homestays,
  })
})

export const getHomestayDetail = asyncHandler(async (req, res) => {
  const homestay = await homestayService.getHomestayDetail(req.params.id)
  res.json({
    success: true,
    data: homestay,
  })
})

export const createHomestay = asyncHandler(async (req, res) => {
  const homestay = await homestayService.createHomestay(req.user, req.body)
  res.status(201).json({
    success: true,
    message: 'Tạo homestay thành công.',
    data: homestay,
  })
})

export const updateHomestay = asyncHandler(async (req, res) => {
  const homestay = await homestayService.updateHomestay(req.params.id, req.body)
  res.json({
    success: true,
    message: 'Cập nhật homestay thành công.',
    data: homestay,
  })
})

export const deleteHomestay = asyncHandler(async (req, res) => {
  await homestayService.deleteHomestay(req.params.id)
  res.json({
    success: true,
    message: 'Đã xóa homestay.',
  })
})

export const listStaffAssignments = asyncHandler(async (req, res) => {
  const assignments = await homestayService.listStaffAssignments(req.params.id || req.query.homestayId)
  res.json({
    success: true,
    data: assignments,
  })
})

export const assignStaff = asyncHandler(async (req, res) => {
  const assignment = await homestayService.assignStaff({
    homestayId: req.params.id || req.body.homestayId,
    staffId: req.body.staffId,
  })
  res.status(201).json({
    success: true,
    message: 'Phân công nhân viên thành công.',
    data: assignment,
  })
})

export const unassignStaff = asyncHandler(async (req, res) => {
  await homestayService.unassignStaff({
    homestayId: req.params.id,
    staffId: req.params.staffId,
  })
  res.json({
    success: true,
    message: 'Đã hủy phân công nhân viên.',
  })
})

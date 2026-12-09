import * as extraService from '../services/extraService.service.js'
import { asyncHandler } from '../utils/errors.js'

export const listServices = asyncHandler(async (req, res) => {
  const services = await extraService.listServices(req.query, req.user)
  res.json({ success: true, data: services })
})

export const createService = asyncHandler(async (req, res) => {
  const service = await extraService.createService(req.body)
  res.status(201).json({
    success: true,
    message: 'Tạo dịch vụ thành công.',
    data: service,
  })
})

export const updateService = asyncHandler(async (req, res) => {
  const service = await extraService.updateService(req.params.id, req.body)
  res.json({
    success: true,
    message: 'Cập nhật dịch vụ thành công.',
    data: service,
  })
})

export const deleteService = asyncHandler(async (req, res) => {
  await extraService.deleteService(req.params.id)
  res.json({
    success: true,
    message: 'Đã xóa dịch vụ.',
  })
})

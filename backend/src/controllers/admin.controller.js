import * as adminService from '../services/admin.service.js'
import { asyncHandler } from '../utils/errors.js'

export const getDashboard = asyncHandler(async (req, res) => {
  const stats = await adminService.getDashboardStats()
  res.json({
    success: true,
    data: stats,
  })
})

export const getRevenueByOwner = asyncHandler(async (req, res) => {
  const data = await adminService.getRevenueByOwner()
  res.json({ success: true, data })
})

export const getRevenueMonthly = asyncHandler(async (req, res) => {
  const data = await adminService.getRevenueMonthly()
  res.json({ success: true, data })
})

export const getRevenuePerHomestay = asyncHandler(async (req, res) => {
  const data = await adminService.getRevenuePerHomestay()
  res.json({ success: true, data })
})

export const getRoomOccupancy = asyncHandler(async (req, res) => {
  const data = await adminService.getRoomOccupancy()
  res.json({ success: true, data })
})

import * as adminModel from '../models/admin.model.js'

export async function getDashboardStats() {
  const [summary, revenuePerHomestay, revenueMonthly, roomOccupancy] = await Promise.all([
    adminModel.getSummaryCounts(),
    adminModel.getRevenuePerHomestay(),
    adminModel.getRevenueMonthly(),
    adminModel.getRoomOccupancy(),
  ])

  return {
    summary,
    revenuePerHomestay,
    revenueMonthly,
    roomOccupancy,
  }
}

export const getRevenueByOwner = () => adminModel.getRevenueByOwner()
export const getRevenueMonthly = () => adminModel.getRevenueMonthly()
export const getRevenuePerHomestay = () => adminModel.getRevenuePerHomestay()
export const getRoomOccupancy = () => adminModel.getRoomOccupancy()

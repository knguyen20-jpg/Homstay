import { Router } from 'express'
import * as adminController from '../controllers/admin.controller.js'
import { authenticate, authorize } from '../middlewares/auth.middleware.js'

const router = Router()

router.use(authenticate, authorize('admin'))

router.get('/dashboard', adminController.getDashboard)
router.get('/revenue/by-owner', adminController.getRevenueByOwner)
router.get('/revenue/monthly', adminController.getRevenueMonthly)
router.get('/revenue/per-homestay', adminController.getRevenuePerHomestay)
router.get('/occupancy', adminController.getRoomOccupancy)

export default router

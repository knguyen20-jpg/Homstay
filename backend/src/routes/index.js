import { Router } from 'express'
import adminRoutes from './admin.routes.js'
import authRoutes from './auth.routes.js'
import bookingRoutes from './booking.routes.js'
import healthRoutes from './health.routes.js'
import homestayRoutes from './homestay.routes.js'
import promotionRoutes from './promotion.routes.js'
import reviewRoutes from './review.routes.js'
import roomRoutes from './room.routes.js'
import serviceRoutes from './service.routes.js'
import userRoutes from './user.routes.js'

const router = Router()

router.use('/health', healthRoutes)
router.use('/auth', authRoutes)
router.use('/users', userRoutes)
router.use('/homestays', homestayRoutes)
router.use('/rooms', roomRoutes)
router.use('/services', serviceRoutes)
router.use('/bookings', bookingRoutes)
router.use('/reviews', reviewRoutes)
router.use('/promotions', promotionRoutes)
router.use('/admin', adminRoutes)

export default router

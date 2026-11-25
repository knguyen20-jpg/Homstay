import { Router } from 'express'
import * as bookingController from '../controllers/booking.controller.js'
import { authenticate, authorize } from '../middlewares/auth.middleware.js'

const router = Router()

router.use(authenticate)

router.post('/', bookingController.createBooking)
router.get('/my', bookingController.getMyBookings)
router.get('/', authorize('admin', 'staff'), bookingController.getAllBookings)
router.get('/:id', bookingController.getBookingDetail)
router.patch('/:id/cancel', bookingController.cancelBooking)
router.patch('/:id/status', authorize('admin', 'staff'), bookingController.updateBookingStatus)
router.post('/:id/payment', bookingController.updateBookingPayment)
router.patch('/:id/payment', authorize('admin', 'staff'), bookingController.updateBookingPayment)

export default router

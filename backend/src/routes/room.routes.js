import { Router } from 'express'
import * as roomController from '../controllers/room.controller.js'
import { authenticate, authorize, optionalAuthenticate } from '../middlewares/auth.middleware.js'

const router = Router()

router.get('/types', roomController.getRoomTypes)
router.get('/amenities', roomController.getAmenities)
router.get('/', optionalAuthenticate, roomController.listRooms)
router.get('/:id', roomController.getRoomDetail)
router.get('/:id/availability', roomController.checkAvailability)
router.get('/:id/booked-dates', roomController.getBookedDates)

router.post('/', authenticate, authorize('admin'), roomController.createRoom)
router.put('/:id', authenticate, authorize('admin', 'staff'), roomController.updateRoom)
router.delete('/:id', authenticate, authorize('admin'), roomController.deleteRoom)

export default router

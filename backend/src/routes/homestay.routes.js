import { Router } from 'express'
import * as homestayController from '../controllers/homestay.controller.js'
import { authenticate, authorize, optionalAuthenticate } from '../middlewares/auth.middleware.js'

const router = Router()

router.get('/', optionalAuthenticate, homestayController.listHomestays)
router.get('/staff-assignments', authenticate, authorize('admin'), homestayController.listStaffAssignments)
router.get('/:id', homestayController.getHomestayDetail)

router.post('/', authenticate, authorize('admin'), homestayController.createHomestay)
router.put('/:id', authenticate, authorize('admin'), homestayController.updateHomestay)
router.delete('/:id', authenticate, authorize('admin'), homestayController.deleteHomestay)

router.get('/:id/staff', authenticate, authorize('admin'), homestayController.listStaffAssignments)
router.post('/:id/staff', authenticate, authorize('admin'), homestayController.assignStaff)
router.delete('/:id/staff/:staffId', authenticate, authorize('admin'), homestayController.unassignStaff)

export default router

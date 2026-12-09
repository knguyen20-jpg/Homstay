import { Router } from 'express'
import * as serviceController from '../controllers/service.controller.js'
import { authenticate, authorize, optionalAuthenticate } from '../middlewares/auth.middleware.js'

const router = Router()

router.get('/', optionalAuthenticate, serviceController.listServices)
router.post('/', authenticate, authorize('admin'), serviceController.createService)
router.put('/:id', authenticate, authorize('admin'), serviceController.updateService)
router.delete('/:id', authenticate, authorize('admin'), serviceController.deleteService)

export default router

import { Router } from 'express'
import * as promotionController from '../controllers/promotion.controller.js'
import { authenticate, authorize } from '../middlewares/auth.middleware.js'

const router = Router()

router.get('/active', promotionController.listActivePromotions)
router.get('/validate', promotionController.validatePromotion)
router.get('/', authenticate, authorize('admin'), promotionController.listPromotions)
router.post('/', authenticate, authorize('admin'), promotionController.createPromotion)
router.put('/:id', authenticate, authorize('admin'), promotionController.updatePromotion)
router.delete('/:id', authenticate, authorize('admin'), promotionController.deletePromotion)

export default router

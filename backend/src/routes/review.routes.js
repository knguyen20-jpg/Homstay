import { Router } from 'express'
import * as reviewController from '../controllers/review.controller.js'
import { authenticate, authorize } from '../middlewares/auth.middleware.js'

const router = Router()

router.get('/featured', reviewController.listFeaturedReviews)
router.get('/room/:roomId', reviewController.listRoomReviews)
router.get('/homestay/:homestayId', reviewController.listHomestayReviews)

router.get('/', authenticate, authorize('admin'), reviewController.listAllReviews)
router.post('/', authenticate, authorize('customer'), reviewController.createReview)
router.put('/:id', authenticate, authorize('customer'), reviewController.updateReview)
router.delete('/:id', authenticate, reviewController.deleteReview)

export default router

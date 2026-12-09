import { Router } from 'express'
import * as userController from '../controllers/user.controller.js'
import { authenticate, authorize } from '../middlewares/auth.middleware.js'

const router = Router()

router.use(authenticate)

router.get('/profile', userController.getProfile)
router.put('/profile', userController.updateProfile)
router.put('/password', userController.changePassword)

router.get('/', authorize('admin'), userController.listUsers)
router.post('/', authorize('admin'), userController.createUserByAdmin)
router.get('/:id', authorize('admin'), userController.getUserById)
router.put('/:id', authorize('admin'), userController.updateUserByAdmin)
router.patch('/:id', authorize('admin'), userController.updateUserByAdmin)
router.delete('/:id', authorize('admin'), userController.deleteUserByAdmin)

export default router

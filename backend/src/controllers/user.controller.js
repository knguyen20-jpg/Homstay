import * as userService from '../services/user.service.js'
import { asyncHandler } from '../utils/errors.js'

export const getProfile = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: req.user,
  })
})

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await userService.updateMyProfile(req.user.user_id, req.body)
  res.json({
    success: true,
    message: 'Cập nhật thông tin cá nhân thành công.',
    data: user,
  })
})

export const changePassword = asyncHandler(async (req, res) => {
  await userService.changeMyPassword(req.user.user_id, req.body)
  res.json({
    success: true,
    message: 'Đổi mật khẩu thành công.',
  })
})

export const listUsers = asyncHandler(async (req, res) => {
  const users = await userService.listUsers(req.query)
  res.json({
    success: true,
    data: users,
  })
})

export const getUserById = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id)
  res.json({
    success: true,
    data: user,
  })
})

export const updateUserByAdmin = asyncHandler(async (req, res) => {
  const user = await userService.updateUserByAdmin(req.params.id, req.user.user_id, req.body)
  res.json({
    success: true,
    message: 'Cập nhật người dùng thành công.',
    data: user,
  })
})

export const createUserByAdmin = asyncHandler(async (req, res) => {
  const user = await userService.createUserByAdmin(req.body)
  res.status(201).json({
    success: true,
    message: 'Tạo tài khoản người dùng thành công.',
    data: user,
  })
})

export const deleteUserByAdmin = asyncHandler(async (req, res) => {
  await userService.deleteUserByAdmin(req.params.id, req.user.user_id)
  res.json({
    success: true,
    message: 'Đã xóa người dùng.',
  })
})

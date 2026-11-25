import * as authService from '../services/auth.service.js'
import { asyncHandler } from '../utils/errors.js'

export const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body)
  res.status(201).json({
    success: true,
    message: 'Đăng ký tài khoản thành công.',
    data: result,
  })
})

export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body)
  res.json({
    success: true,
    message: 'Đăng nhập thành công.',
    data: result,
  })
})

export const logout = asyncHandler(async (req, res) => {
  authService.logout(req.authPayload)
  res.json({
    success: true,
    message: 'Đăng xuất thành công.',
  })
})

export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: { user: req.user },
  })
})

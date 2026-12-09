import * as promotionService from '../services/promotion.service.js'
import { asyncHandler } from '../utils/errors.js'

export const listPromotions = asyncHandler(async (req, res) => {
  const promotions = await promotionService.listPromotions()
  res.json({
    success: true,
    data: promotions,
  })
})

export const listActivePromotions = asyncHandler(async (req, res) => {
  const promotions = await promotionService.listActivePromotions()
  res.json({
    success: true,
    data: promotions,
  })
})

export const validatePromotion = asyncHandler(async (req, res) => {
  const code = req.query.code || req.body?.code
  const promotion = await promotionService.validatePromotionCode(code)
  res.json({
    success: true,
    data: promotion,
  })
})

export const createPromotion = asyncHandler(async (req, res) => {
  const promotion = await promotionService.createPromotion(req.body)
  res.status(201).json({
    success: true,
    message: 'Tạo mã khuyến mãi thành công.',
    data: promotion,
  })
})

export const updatePromotion = asyncHandler(async (req, res) => {
  const promotion = await promotionService.updatePromotion(req.params.id, req.body)
  res.json({
    success: true,
    message: 'Cập nhật mã khuyến mãi thành công.',
    data: promotion,
  })
})

export const deletePromotion = asyncHandler(async (req, res) => {
  await promotionService.deletePromotion(req.params.id)
  res.json({
    success: true,
    message: 'Đã xóa mã khuyến mãi.',
  })
})

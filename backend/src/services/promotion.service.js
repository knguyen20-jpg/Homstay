import * as promotionModel from '../models/promotion.model.js'
import { AppError } from '../utils/errors.js'
import { requireNonEmptyString, requirePositiveInt, validateDateString } from '../utils/validators.js'

export async function listPromotions() {
  return promotionModel.findAll()
}

export async function listActivePromotions() {
  return promotionModel.findActive()
}

export async function validatePromotionCode(code) {
  const cleanCode = requireNonEmptyString(code, 'Mã khuyến mãi', { min: 2, max: 30 })
  const promo = await promotionModel.findByCode(cleanCode)
  if (!promo) throw new AppError('Mã khuyến mãi không tồn tại.', 404)
  if (!promo.is_active) {
    throw new AppError('Mã khuyến mãi đã hết hạn hoặc chưa đến thời gian áp dụng.', 400)
  }
  return promo
}

export async function createPromotion(payload) {
  const code = requireNonEmptyString(payload.code, 'Mã khuyến mãi', { min: 2, max: 30 })
  const discount = Number(payload.discount)
  if (!Number.isFinite(discount) || discount < 0 || discount > 100) {
    throw new AppError('Mức giảm giá phải nằm trong khoảng 0 đến 100 (%).', 400)
  }
  const startDate = validateDateString(payload.startDate, 'Ngày bắt đầu')
  const endDate = validateDateString(payload.endDate, 'Ngày kết thúc')
  if (endDate < startDate) {
    throw new AppError('Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.', 400)
  }

  return promotionModel.create({ code, discount, startDate, endDate })
}

export async function updatePromotion(promotionId, payload) {
  const id = requirePositiveInt(promotionId, 'promotionId')
  let discount
  if (payload.discount !== undefined) {
    discount = Number(payload.discount)
    if (!Number.isFinite(discount) || discount < 0 || discount > 100) {
      throw new AppError('Mức giảm giá phải nằm trong khoảng 0 đến 100 (%).', 400)
    }
  }
  const startDate = payload.startDate !== undefined ? validateDateString(payload.startDate, 'Ngày bắt đầu') : undefined
  const endDate = payload.endDate !== undefined ? validateDateString(payload.endDate, 'Ngày kết thúc') : undefined
  if (startDate && endDate && endDate < startDate) {
    throw new AppError('Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.', 400)
  }

  const updated = await promotionModel.update(id, {
    code: payload.code !== undefined ? requireNonEmptyString(payload.code, 'Mã khuyến mãi', { min: 2, max: 30 }) : undefined,
    discount,
    startDate,
    endDate,
  })
  if (!updated) throw new AppError('Không tìm thấy mã khuyến mãi.', 404)
  return updated
}

export async function deletePromotion(promotionId) {
  const id = requirePositiveInt(promotionId, 'promotionId')
  const deleted = await promotionModel.remove(id)
  if (!deleted) throw new AppError('Không tìm thấy mã khuyến mãi.', 404)
}

import * as reviewService from '../services/review.service.js'
import { asyncHandler } from '../utils/errors.js'

export const listRoomReviews = asyncHandler(async (req, res) => {
  const reviews = await reviewService.listRoomReviews(req.params.roomId)
  res.json({
    success: true,
    data: reviews,
  })
})

export const listHomestayReviews = asyncHandler(async (req, res) => {
  const reviews = await reviewService.listHomestayReviews(req.params.homestayId)
  res.json({
    success: true,
    data: reviews,
  })
})

export const listAllReviews = asyncHandler(async (req, res) => {
  const reviews = await reviewService.listAllReviews()
  res.json({
    success: true,
    data: reviews,
  })
})

export const listFeaturedReviews = asyncHandler(async (req, res) => {
  const reviews = await reviewService.listFeaturedReviews(6)
  res.json({
    success: true,
    data: reviews,
  })
})

export const createReview = asyncHandler(async (req, res) => {
  const review = await reviewService.createReview(req.user.user_id, req.body)
  res.status(201).json({
    success: true,
    message: 'Gửi đánh giá thành công.',
    data: review,
  })
})

export const updateReview = asyncHandler(async (req, res) => {
  const review = await reviewService.updateReview(req.user.user_id, req.params.id, req.body)
  res.json({
    success: true,
    message: 'Cập nhật đánh giá thành công.',
    data: review,
  })
})

export const deleteReview = asyncHandler(async (req, res) => {
  await reviewService.deleteReview(req.user, req.params.id)
  res.json({
    success: true,
    message: 'Đã xóa đánh giá.',
  })
})

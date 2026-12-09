import * as bookingModel from '../models/booking.model.js'
import * as reviewModel from '../models/review.model.js'
import { AppError } from '../utils/errors.js'
import { requirePositiveInt } from '../utils/validators.js'

export async function listRoomReviews(roomId) {
  const id = requirePositiveInt(roomId, 'roomId')
  return reviewModel.findByRoomId(id)
}

export async function listHomestayReviews(homestayId) {
  const id = requirePositiveInt(homestayId, 'homestayId')
  return reviewModel.findByHomestayId(id)
}

export async function listAllReviews() {
  return reviewModel.findAll()
}

export async function listFeaturedReviews(limit = 6) {
  return reviewModel.findFeatured(limit)
}

export async function createReview(customerId, { bookingId, rating, comment }) {
  const bId = requirePositiveInt(bookingId, 'bookingId')
  const numericRating = Number(rating)
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    throw new AppError('Điểm đánh giá phải là số nguyên từ 1 đến 5.', 400)
  }

  const booking = await bookingModel.findById(bId)
  if (!booking) throw new AppError('Không tìm thấy đơn đặt phòng.', 404)
  if (booking.customer_id !== customerId) {
    throw new AppError('Bạn chỉ có thể đánh giá đơn đặt phòng của chính mình.', 403)
  }
  if (booking.status !== 'completed') {
    throw new AppError('Chỉ có thể đánh giá sau khi đơn đặt phòng đã hoàn thành (completed).', 400)
  }

  const existing = await reviewModel.findByBookingId(bId)
  if (existing) {
    throw new AppError('Đơn đặt phòng này đã được đánh giá.', 409)
  }

  const cleanComment = comment ? String(comment).trim() : null
  return reviewModel.create({ bookingId: bId, rating: numericRating, comment: cleanComment })
}

export async function updateReview(customerId, reviewId, { rating, comment }) {
  const id = requirePositiveInt(reviewId, 'reviewId')
  const review = await reviewModel.findById(id)
  if (!review) throw new AppError('Không tìm thấy đánh giá.', 404)

  const booking = await bookingModel.findById(review.booking_id)
  if (!booking || booking.customer_id !== customerId) {
    throw new AppError('Bạn không có quyền sửa đánh giá này.', 403)
  }

  const numericRating = Number(rating)
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    throw new AppError('Điểm đánh giá phải là số nguyên từ 1 đến 5.', 400)
  }

  const cleanComment = comment ? String(comment).trim() : null
  return reviewModel.update(id, { rating: numericRating, comment: cleanComment })
}

export async function deleteReview(actorUser, reviewId) {
  const id = requirePositiveInt(reviewId, 'reviewId')
  const review = await reviewModel.findById(id)
  if (!review) throw new AppError('Không tìm thấy đánh giá.', 404)

  if (actorUser.role !== 'admin') {
    const booking = await bookingModel.findById(review.booking_id)
    if (!booking || booking.customer_id !== actorUser.user_id) {
      throw new AppError('Bạn không có quyền xóa đánh giá này.', 403)
    }
  }

  await reviewModel.remove(id)
}

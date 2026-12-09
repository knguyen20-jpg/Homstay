import { query } from '../config/db.js'

export async function findByRoomId(roomId) {
  const { rows } = await query(
    `SELECT
       rv.review_id,
       rv.booking_id,
       rv.rating,
       rv.comment,
       rv.created_at,
       u.full_name AS customer_name
     FROM reviews rv
     JOIN bookings b ON b.booking_id = rv.booking_id
     JOIN users u ON u.user_id = b.customer_id
     JOIN booking_details bd ON bd.booking_id = b.booking_id
     WHERE bd.room_id = $1
     ORDER BY rv.created_at DESC`,
    [roomId],
  )
  return rows
}

export async function findByHomestayId(homestayId) {
  const { rows } = await query(
    `SELECT
       rv.review_id,
       rv.booking_id,
       rv.rating,
       rv.comment,
       rv.created_at,
       u.full_name AS customer_name
     FROM reviews rv
     JOIN bookings b ON b.booking_id = rv.booking_id
     JOIN users u ON u.user_id = b.customer_id
     WHERE b.homestay_id = $1
     ORDER BY rv.created_at DESC`,
    [homestayId],
  )
  return rows
}

export async function findAll() {
  const { rows } = await query(
    `SELECT
       rv.review_id,
       rv.booking_id,
       rv.rating,
       rv.comment,
       rv.created_at,
       u.full_name AS customer_name,
       h.homestay_id,
       h.name AS homestay_name
     FROM reviews rv
     JOIN bookings b ON b.booking_id = rv.booking_id
     JOIN users u ON u.user_id = b.customer_id
     JOIN homestays h ON h.homestay_id = b.homestay_id
     ORDER BY rv.created_at DESC`,
  )
  return rows
}

export async function findFeatured(limit = 6) {
  const { rows } = await query(
    `SELECT
       rv.review_id,
       rv.rating,
       rv.comment,
       rv.created_at,
       u.full_name AS customer_name,
       h.homestay_id,
       h.name AS homestay_name,
       h.city AS homestay_city
     FROM reviews rv
     JOIN bookings b ON b.booking_id = rv.booking_id
     JOIN users u ON u.user_id = b.customer_id
     JOIN homestays h ON h.homestay_id = b.homestay_id
     WHERE h.status = 'active'
     ORDER BY rv.rating DESC, rv.created_at DESC
     LIMIT $1`,
    [limit],
  )
  return rows
}

export async function findByBookingId(bookingId) {
  const { rows } = await query('SELECT * FROM reviews WHERE booking_id = $1', [bookingId])
  return rows[0] || null
}

export async function findById(reviewId) {
  const { rows } = await query('SELECT * FROM reviews WHERE review_id = $1', [reviewId])
  return rows[0] || null
}

export async function create({ bookingId, rating, comment = null }) {
  const { rows } = await query(
    `INSERT INTO reviews (booking_id, rating, comment)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [bookingId, rating, comment],
  )
  return rows[0]
}

export async function update(reviewId, { rating, comment }) {
  const { rows } = await query(
    `UPDATE reviews
     SET rating = COALESCE($2, rating),
         comment = $3
     WHERE review_id = $1
     RETURNING *`,
    [reviewId, rating ?? null, comment ?? null],
  )
  return rows[0] || null
}

export async function remove(reviewId) {
  const { rowCount } = await query('DELETE FROM reviews WHERE review_id = $1', [reviewId])
  return rowCount > 0
}

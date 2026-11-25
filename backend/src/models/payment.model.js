import { query } from '../config/db.js'

export async function findByBookingId(bookingId) {
  const { rows } = await query(
    'SELECT * FROM payments WHERE booking_id = $1 ORDER BY payment_id DESC LIMIT 1',
    [bookingId],
  )
  return rows[0] || null
}

export async function upsertPayment({ bookingId, amount, method, status = 'pending' }) {
  const existing = await findByBookingId(bookingId)
  const paidAt = status === 'completed' ? new Date() : null

  if (existing) {
    const { rows } = await query(
      `UPDATE payments
       SET amount = COALESCE($2, amount),
           method = COALESCE($3, method),
           status = COALESCE($4, status),
           paid_at = CASE WHEN $4 = 'completed' THEN COALESCE(paid_at, NOW()) ELSE paid_at END
       WHERE payment_id = $1
       RETURNING *`,
      [existing.payment_id, amount ?? null, method ?? null, status ?? null],
    )
    return rows[0]
  }

  const { rows } = await query(
    `INSERT INTO payments (booking_id, amount, method, status, paid_at)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [bookingId, amount, method, status, paidAt],
  )
  return rows[0]
}

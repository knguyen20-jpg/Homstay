import { query } from '../config/db.js'

export async function getSummaryCounts() {
  const { rows } = await query(`
    SELECT
      (SELECT COUNT(*)::int FROM users WHERE role = 'customer') AS total_customers,
      (SELECT COUNT(*)::int FROM homestays WHERE status = 'active') AS active_homestays,
      (SELECT COUNT(*)::int FROM rooms) AS total_rooms,
      (SELECT COUNT(*)::int FROM bookings) AS total_bookings,
      (SELECT COUNT(*)::int FROM bookings WHERE status = 'pending') AS pending_bookings,
      (SELECT COALESCE(SUM(amount), 0)::numeric(14,2) FROM payments WHERE status = 'completed') AS total_revenue
  `)
  return rows[0]
}

export async function getRevenueMonthly() {
  const { rows } = await query('SELECT * FROM v_revenue_monthly ORDER BY month DESC, homestay_id ASC')
  return rows
}

export async function getRevenuePerHomestay() {
  const { rows } = await query('SELECT * FROM v_revenue_per_homestay ORDER BY total_revenue DESC, homestay_id ASC')
  return rows
}

export async function getRevenueByOwner() {
  const { rows } = await query('SELECT * FROM v_revenue_by_owner ORDER BY total_revenue DESC')
  return rows
}

export async function getRoomOccupancy() {
  const { rows } = await query('SELECT * FROM v_room_occupancy ORDER BY total_booked_days DESC, room_id ASC')
  return rows
}

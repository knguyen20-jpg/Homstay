import { query } from '../config/db.js'

export async function findAll({ city, search, status, ownerId, staffId, includeInactive = false } = {}) {
  const conditions = []
  const params = []

  if (!includeInactive && !status) {
    conditions.push(`h.status = 'active'`)
  } else if (status) {
    params.push(status)
    conditions.push(`h.status = $${params.length}`)
  }

  if (city) {
    params.push(city)
    conditions.push(`LOWER(h.city) = LOWER($${params.length})`)
  }

  if (ownerId) {
    params.push(ownerId)
    conditions.push(`h.owner_id = $${params.length}`)
  }

  if (staffId) {
    params.push(staffId)
    conditions.push(
      `EXISTS (SELECT 1 FROM staff_assignments sa WHERE sa.homestay_id = h.homestay_id AND sa.staff_id = $${params.length})`,
    )
  }

  if (search) {
    params.push(`%${search}%`)
    const idx = params.length
    conditions.push(
      `(h.name ILIKE $${idx} OR h.city ILIKE $${idx} OR COALESCE(h.district, '') ILIKE $${idx} OR h.address ILIKE $${idx})`,
    )
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''

  const { rows } = await query(
    `SELECT
       h.homestay_id,
       h.owner_id,
       u.full_name AS owner_name,
       h.name,
       h.address,
       h.city,
       h.district,
       h.description,
       h.image_url,
       h.status,
       COUNT(DISTINCT r.room_id)::int AS room_count,
       MIN(r.price)::numeric(12,2) AS lowest_price,
       ROUND(AVG(rv.rating), 1)::float AS avg_rating,
       COUNT(DISTINCT rv.review_id)::int AS review_count
     FROM homestays h
     JOIN users u ON u.user_id = h.owner_id
     LEFT JOIN rooms r ON r.homestay_id = h.homestay_id
     LEFT JOIN bookings b ON b.homestay_id = h.homestay_id
     LEFT JOIN reviews rv ON rv.booking_id = b.booking_id
     ${where}
     GROUP BY h.homestay_id, u.full_name
     ORDER BY h.homestay_id ASC`,
    params,
  )

  return rows
}

export async function findById(homestayId) {
  const { rows } = await query(
    `SELECT
       h.homestay_id,
       h.owner_id,
       u.full_name AS owner_name,
       h.name,
       h.address,
       h.city,
       h.district,
       h.description,
       h.image_url,
       h.status,
       ROUND(AVG(rv.rating), 1)::float AS avg_rating,
       COUNT(DISTINCT rv.review_id)::int AS review_count
     FROM homestays h
     JOIN users u ON u.user_id = h.owner_id
     LEFT JOIN bookings b ON b.homestay_id = h.homestay_id
     LEFT JOIN reviews rv ON rv.booking_id = b.booking_id
     WHERE h.homestay_id = $1
     GROUP BY h.homestay_id, u.full_name`,
    [homestayId],
  )
  return rows[0] || null
}

export async function create({ ownerId, name, address, city, district = null, description = null, imageUrl = null, status = 'active' }) {
  const { rows } = await query(
    `INSERT INTO homestays (owner_id, name, address, city, district, description, image_url, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [ownerId, name, address, city, district, description, imageUrl, status],
  )
  return rows[0]
}

export async function update(homestayId, { name, address, city, district, description, imageUrl, hasImageUrl = false, status }) {
  const { rows } = await query(
    `UPDATE homestays
     SET name = COALESCE($2, name),
         address = COALESCE($3, address),
         city = COALESCE($4, city),
         district = COALESCE($5, district),
         description = COALESCE($6, description),
         image_url = CASE WHEN $7::boolean THEN $8 ELSE image_url END,
         status = COALESCE($9, status)
     WHERE homestay_id = $1
     RETURNING *`,
    [
      homestayId,
      name ?? null,
      address ?? null,
      city ?? null,
      district ?? null,
      description ?? null,
      hasImageUrl,
      imageUrl ?? null,
      status ?? null,
    ],
  )
  return rows[0] || null
}

export async function remove(homestayId) {
  const { rowCount } = await query('DELETE FROM homestays WHERE homestay_id = $1', [homestayId])
  return rowCount > 0
}

export async function isStaffAssigned(staffId, homestayId) {
  const { rows } = await query(
    'SELECT 1 FROM staff_assignments WHERE staff_id = $1 AND homestay_id = $2',
    [staffId, homestayId],
  )
  return rows.length > 0
}

export async function assignStaff({ staffId, homestayId }) {
  const { rows } = await query(
    `INSERT INTO staff_assignments (staff_id, homestay_id)
     VALUES ($1, $2)
     ON CONFLICT (staff_id, homestay_id) DO UPDATE SET assigned_at = staff_assignments.assigned_at
     RETURNING *`,
    [staffId, homestayId],
  )
  return rows[0]
}

export async function unassignStaff({ staffId, homestayId }) {
  const { rowCount } = await query(
    'DELETE FROM staff_assignments WHERE staff_id = $1 AND homestay_id = $2',
    [staffId, homestayId],
  )
  return rowCount > 0
}

export async function listStaffAssignments(homestayId = null) {
  const params = []
  const where = homestayId ? (params.push(homestayId), 'WHERE sa.homestay_id = $1') : ''
  const { rows } = await query(
    `SELECT
       sa.assignment_id,
       sa.staff_id,
       u.full_name AS staff_name,
       u.email AS staff_email,
       sa.homestay_id,
       h.name AS homestay_name,
       sa.assigned_at
     FROM staff_assignments sa
     JOIN users u ON u.user_id = sa.staff_id
     JOIN homestays h ON h.homestay_id = sa.homestay_id
     ${where}
     ORDER BY sa.assigned_at DESC`,
    params,
  )
  return rows
}

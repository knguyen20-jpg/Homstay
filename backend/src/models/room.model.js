import { query, withTransaction } from '../config/db.js'

export async function findAll({
  homestayId,
  homestayIds,
  roomIds,
  amenityIds,
  staffId,
  city,
  type,
  minPrice,
  maxPrice,
  capacity,
  status,
  search,
  checkIn,
  checkOut,
  includeInactiveHomestays = false,
} = {}) {
  const conditions = []
  const params = []

  if (!includeInactiveHomestays) {
    conditions.push(`h.status = 'active'`)
  }

  if (homestayId) {
    params.push(homestayId)
    conditions.push(`r.homestay_id = $${params.length}`)
  }

  if (Array.isArray(homestayIds) && homestayIds.length > 0) {
    params.push(homestayIds)
    conditions.push(`r.homestay_id = ANY($${params.length}::int[])`)
  }

  if (Array.isArray(roomIds) && roomIds.length > 0) {
    params.push(roomIds)
    conditions.push(`r.room_id = ANY($${params.length}::int[])`)
  }

  if (Array.isArray(amenityIds) && amenityIds.length > 0) {
    params.push(amenityIds)
    const idx = params.length
    params.push(amenityIds.length)
    const lenIdx = params.length
    conditions.push(
      `(SELECT COUNT(DISTINCT ra_f.amenity_id) FROM room_amenities ra_f WHERE ra_f.room_id = r.room_id AND ra_f.amenity_id = ANY($${idx}::int[])) = $${lenIdx}`,
    )
  }

  if (staffId) {
    params.push(staffId)
    conditions.push(
      `EXISTS (SELECT 1 FROM staff_assignments sa WHERE sa.homestay_id = r.homestay_id AND sa.staff_id = $${params.length})`,
    )
  }

  if (city) {
    params.push(city)
    conditions.push(`LOWER(h.city) = LOWER($${params.length})`)
  }

  if (type) {
    params.push(type)
    conditions.push(`LOWER(rt.type_name) = LOWER($${params.length})`)
  }

  if (minPrice !== undefined && minPrice !== null && minPrice !== '') {
    params.push(Number(minPrice))
    conditions.push(`r.price >= $${params.length}`)
  }

  if (maxPrice !== undefined && maxPrice !== null && maxPrice !== '') {
    params.push(Number(maxPrice))
    conditions.push(`r.price <= $${params.length}`)
  }

  if (capacity) {
    params.push(Number(capacity))
    conditions.push(`r.capacity >= $${params.length}`)
  }

  if (status) {
    params.push(status)
    conditions.push(`r.status = $${params.length}`)
  }

  if (search) {
    params.push(`%${search}%`)
    const idx = params.length
    conditions.push(
      `(r.room_name ILIKE $${idx} OR h.name ILIKE $${idx} OR h.city ILIKE $${idx} OR rt.type_name ILIKE $${idx})`,
    )
  }

  if (checkIn && checkOut) {
    params.push(checkIn, checkOut)
    const inIdx = params.length - 1
    const outIdx = params.length
    conditions.push(`r.status <> 'maintenance'`)
    conditions.push(`public.check_room_availability(r.room_id, $${inIdx}::date, $${outIdx}::date) = true`)
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''

  const { rows } = await query(
    `SELECT
       r.room_id,
       r.homestay_id,
       r.room_type_id,
       r.room_name,
       r.price,
       r.capacity,
       r.image_url,
       r.status,
       rt.type_name AS room_type,
       rt.description AS room_type_description,
       h.name AS homestay_name,
       h.city,
       h.district,
       h.address,
       h.status AS homestay_status,
       COALESCE(
         ARRAY_AGG(a.name ORDER BY a.amenity_id) FILTER (WHERE a.amenity_id IS NOT NULL),
         '{}'
       ) AS amenities
     FROM rooms r
     JOIN homestays h ON h.homestay_id = r.homestay_id
     JOIN room_types rt ON rt.room_type_id = r.room_type_id
     LEFT JOIN room_amenities ra ON ra.room_id = r.room_id
     LEFT JOIN amenities a ON a.amenity_id = ra.amenity_id
     ${where}
     GROUP BY r.room_id, rt.room_type_id, h.homestay_id
     ORDER BY r.room_id ASC`,
    params,
  )

  return rows
}

export async function findById(roomId) {
  const { rows } = await query(
    `SELECT
       r.room_id,
       r.homestay_id,
       r.room_type_id,
       r.room_name,
       r.price,
       r.capacity,
       r.image_url,
       r.status,
       rt.type_name AS room_type,
       rt.description AS room_type_description,
       h.owner_id,
       h.name AS homestay_name,
       h.city,
       h.district,
       h.address,
       h.description AS homestay_description,
       h.status AS homestay_status,
       COALESCE(
         ARRAY_AGG(a.name ORDER BY a.amenity_id) FILTER (WHERE a.amenity_id IS NOT NULL),
         '{}'
       ) AS amenities
     FROM rooms r
     JOIN homestays h ON h.homestay_id = r.homestay_id
     JOIN room_types rt ON rt.room_type_id = r.room_type_id
     LEFT JOIN room_amenities ra ON ra.room_id = r.room_id
     LEFT JOIN amenities a ON a.amenity_id = ra.amenity_id
     WHERE r.room_id = $1
     GROUP BY r.room_id, rt.room_type_id, h.homestay_id`,
    [roomId],
  )
  return rows[0] || null
}

export async function checkAvailability(roomId, checkIn, checkOut) {
  const { rows } = await query(
    `SELECT
       r.room_id,
       r.status AS room_status,
       h.status AS homestay_status,
       public.check_room_availability(r.room_id, $2::date, $3::date) AS period_free
     FROM rooms r
     JOIN homestays h ON h.homestay_id = r.homestay_id
     WHERE r.room_id = $1`,
    [roomId, checkIn, checkOut],
  )
  if (!rows[0]) return null
  const row = rows[0]
  return {
    roomId: row.room_id,
    available: row.homestay_status === 'active' && row.room_status !== 'maintenance' && row.period_free,
    roomStatus: row.room_status,
    homestayStatus: row.homestay_status,
  }
}

export async function create({ homestayId, roomTypeId, roomName, price, capacity, imageUrl = null, status = 'available', amenityIds = [] }) {
  return withTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO rooms (homestay_id, room_type_id, room_name, price, capacity, image_url, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [homestayId, roomTypeId, roomName, price, capacity, imageUrl, status],
    )
    const room = rows[0]

    if (Array.isArray(amenityIds) && amenityIds.length > 0) {
      await client.query(
        `INSERT INTO room_amenities (room_id, amenity_id)
         SELECT $1, UNNEST($2::int[])
         ON CONFLICT DO NOTHING`,
        [room.room_id, amenityIds],
      )
    }

    return room
  })
}

export async function update(roomId, { roomTypeId, roomName, price, capacity, imageUrl, hasImageUrl = false, status, amenityIds }) {
  return withTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE rooms
       SET room_type_id = COALESCE($2, room_type_id),
           room_name = COALESCE($3, room_name),
           price = COALESCE($4, price),
           capacity = COALESCE($5, capacity),
           image_url = CASE WHEN $6::boolean THEN $7 ELSE image_url END,
           status = COALESCE($8, status)
       WHERE room_id = $1
       RETURNING *`,
      [roomId, roomTypeId ?? null, roomName ?? null, price ?? null, capacity ?? null, hasImageUrl, imageUrl ?? null, status ?? null],
    )
    const room = rows[0]
    if (!room) return null

    if (Array.isArray(amenityIds)) {
      await client.query('DELETE FROM room_amenities WHERE room_id = $1', [roomId])
      if (amenityIds.length > 0) {
        await client.query(
          `INSERT INTO room_amenities (room_id, amenity_id)
           SELECT $1, UNNEST($2::int[])
           ON CONFLICT DO NOTHING`,
          [roomId, amenityIds],
        )
      }
    }

    return room
  })
}

export async function remove(roomId) {
  const { rowCount } = await query('DELETE FROM rooms WHERE room_id = $1', [roomId])
  return rowCount > 0
}

export async function getRoomTypes() {
  const { rows } = await query('SELECT room_type_id, type_name, description FROM room_types ORDER BY room_type_id ASC')
  return rows
}

export async function getAmenities() {
  const { rows } = await query('SELECT amenity_id, name FROM amenities ORDER BY amenity_id ASC')
  return rows
}

export async function getBookedDates(roomId) {
  const { rows } = await query(
    `SELECT
       LOWER(stay_period)::text AS check_in,
       UPPER(stay_period)::text AS check_out,
       status
     FROM booking_details
     WHERE room_id = $1
       AND status IN ('pending', 'confirmed', 'checked_in')
       AND UPPER(stay_period) >= CURRENT_DATE
     ORDER BY LOWER(stay_period) ASC`,
    [roomId],
  )
  return rows
}

import { query, withTransaction } from '../config/db.js'
import { AppError } from '../utils/errors.js'

const BOOKING_BASE_SELECT = `
  SELECT
    b.booking_id,
    b.customer_id,
    cu.full_name AS customer_name,
    cu.email AS customer_email,
    cu.phone AS customer_phone,
    b.homestay_id,
    h.name AS homestay_name,
    h.city AS homestay_city,
    h.address AS homestay_address,
    b.promotion_id,
    pr.code AS promotion_code,
    pr.discount AS promotion_discount,
    b.check_in,
    b.check_out,
    b.total_price,
    b.status,
    b.created_at,
    COALESCE(
      JSON_AGG(
        DISTINCT JSONB_BUILD_OBJECT(
          'detail_id', bd.detail_id,
          'room_id', bd.room_id,
          'room_name', r.room_name,
          'room_type', rt.type_name,
          'capacity', r.capacity,
          'price_at_book', bd.price_at_book,
          'status', bd.status
        )
      ) FILTER (WHERE bd.detail_id IS NOT NULL),
      '[]'
    ) AS rooms,
    (
      SELECT JSONB_BUILD_OBJECT(
        'payment_id', p.payment_id,
        'amount', p.amount,
        'method', p.method,
        'status', p.status,
        'paid_at', p.paid_at
      )
      FROM payments p
      WHERE p.booking_id = b.booking_id
      ORDER BY p.payment_id DESC
      LIMIT 1
    ) AS payment,
    (
      SELECT JSONB_BUILD_OBJECT(
        'review_id', rv.review_id,
        'rating', rv.rating,
        'comment', rv.comment,
        'created_at', rv.created_at
      )
      FROM reviews rv
      WHERE rv.booking_id = b.booking_id
      LIMIT 1
    ) AS review
  FROM bookings b
  JOIN users cu ON cu.user_id = b.customer_id
  JOIN homestays h ON h.homestay_id = b.homestay_id
  LEFT JOIN promotions pr ON pr.promotion_id = b.promotion_id
  LEFT JOIN booking_details bd ON bd.booking_id = b.booking_id
  LEFT JOIN rooms r ON r.room_id = bd.room_id
  LEFT JOIN room_types rt ON rt.room_type_id = r.room_type_id
`

export async function createWithTransaction({
  customerId,
  roomIds,
  checkIn,
  checkOut,
  nights,
  guests,
  promotionCode,
  paymentMethod,
}) {
  return withTransaction(async (client) => {
    const { rows: roomRows } = await client.query(
      `SELECT r.room_id, r.homestay_id, r.room_name, r.price, r.capacity, r.status, h.status AS homestay_status
       FROM rooms r
       JOIN homestays h ON h.homestay_id = r.homestay_id
       WHERE r.room_id = ANY($1::int[])
       FOR UPDATE OF r`,
      [roomIds],
    )

    if (roomRows.length !== roomIds.length) {
      throw new AppError('Một hoặc nhiều phòng không tồn tại.', 404)
    }

    const homestayIds = new Set(roomRows.map((room) => room.homestay_id))
    if (homestayIds.size !== 1) {
      throw new AppError('Các phòng trong cùng một đơn phải thuộc cùng một homestay.', 400)
    }
    const homestayId = roomRows[0].homestay_id

    let totalCapacity = 0
    for (const room of roomRows) {
      if (room.homestay_status !== 'active') {
        throw new AppError('Homestay này hiện không nhận đặt phòng.', 400)
      }
      if (room.status === 'maintenance') {
        throw new AppError(`Phòng ${room.room_name} đang bảo trì.`, 400)
      }
      const { rows: availRows } = await client.query(
        'SELECT public.check_room_availability($1, $2::date, $3::date) AS is_available',
        [room.room_id, checkIn, checkOut],
      )
      if (!availRows[0]?.is_available) {
        throw new AppError(`Phòng ${room.room_name} đã có người đặt trong thời gian này.`, 409)
      }
      totalCapacity += room.capacity
    }

    if (guests && guests > totalCapacity) {
      throw new AppError(`Số khách (${guests}) vượt quá sức chứa tối đa (${totalCapacity} khách).`, 400)
    }

    let promotion = null
    if (promotionCode) {
      const { rows: promoRows } = await client.query(
        `SELECT promotion_id, code, discount, start_date, end_date
         FROM promotions
         WHERE UPPER(code) = UPPER($1)`,
        [promotionCode.trim()],
      )
      if (!promoRows[0]) {
        throw new AppError('Mã khuyến mãi không tồn tại.', 400)
      }
      promotion = promoRows[0]
      const { rows: dateValidRows } = await client.query(
        'SELECT CURRENT_DATE BETWEEN $1::date AND $2::date AS valid',
        [promotion.start_date, promotion.end_date],
      )
      if (!dateValidRows[0]?.valid) {
        throw new AppError('Mã khuyến mãi đã hết hạn hoặc chưa đến thời gian áp dụng.', 400)
      }
    }

    const baseTotal = roomRows.reduce((sum, room) => sum + Number(room.price) * nights, 0)
    const discountRate = promotion ? Number(promotion.discount) : 0
    const finalTotal = Math.round(baseTotal * (1 - discountRate / 100) * 100) / 100

    const { rows: bookingRows } = await client.query(
      `INSERT INTO bookings (customer_id, homestay_id, promotion_id, check_in, check_out, total_price, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'pending')
       RETURNING booking_id`,
      [customerId, homestayId, promotion ? promotion.promotion_id : null, checkIn, checkOut, finalTotal],
    )
    const bookingId = bookingRows[0].booking_id

    for (const room of roomRows) {
      await client.query(
        `INSERT INTO booking_details (booking_id, room_id, price_at_book)
         VALUES ($1, $2, $3)`,
        [bookingId, room.room_id, room.price],
      )
    }

    if (paymentMethod) {
      await client.query(
        `INSERT INTO payments (booking_id, amount, method, status)
         VALUES ($1, $2, $3, 'pending')`,
        [bookingId, finalTotal, paymentMethod],
      )
    }

    return bookingId
  })
}

export async function findById(bookingId) {
  const { rows } = await query(
    `${BOOKING_BASE_SELECT}
     WHERE b.booking_id = $1
     GROUP BY b.booking_id, cu.user_id, h.homestay_id, pr.promotion_id`,
    [bookingId],
  )
  return rows[0] || null
}

export async function findByCustomer(customerId, { status } = {}) {
  const params = [customerId]
  const statusFilter = status ? (params.push(status), `AND b.status = $${params.length}`) : ''

  const { rows } = await query(
    `${BOOKING_BASE_SELECT}
     WHERE b.customer_id = $1 ${statusFilter}
     GROUP BY b.booking_id, cu.user_id, h.homestay_id, pr.promotion_id
     ORDER BY b.created_at DESC, b.booking_id DESC`,
    params,
  )
  return rows
}

export async function findAll({ status, homestayId, staffId } = {}) {
  const conditions = []
  const params = []

  if (status) {
    params.push(status)
    conditions.push(`b.status = $${params.length}`)
  }
  if (homestayId) {
    params.push(homestayId)
    conditions.push(`b.homestay_id = $${params.length}`)
  }
  if (staffId) {
    params.push(staffId)
    conditions.push(
      `EXISTS (SELECT 1 FROM staff_assignments sa WHERE sa.homestay_id = b.homestay_id AND sa.staff_id = $${params.length})`,
    )
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const { rows } = await query(
    `${BOOKING_BASE_SELECT}
     ${where}
     GROUP BY b.booking_id, cu.user_id, h.homestay_id, pr.promotion_id
     ORDER BY b.created_at DESC, b.booking_id DESC`,
    params,
  )
  return rows
}

export async function updateStatus(bookingId, status) {
  const { rows } = await query(
    `UPDATE bookings
     SET status = $2
     WHERE booking_id = $1
     RETURNING booking_id, status`,
    [bookingId, status],
  )
  return rows[0] || null
}

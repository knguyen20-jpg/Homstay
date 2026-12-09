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
    ) AS review,
    COALESCE(
      (
        SELECT JSONB_AGG(
          JSONB_BUILD_OBJECT(
            'booking_service_id', bs.booking_service_id,
            'service_id', bs.service_id,
            'name', sv.name,
            'unit', sv.unit,
            'quantity', bs.quantity,
            'price_at_book', bs.price_at_book
          ) ORDER BY bs.booking_service_id
        )
        FROM booking_services bs
        JOIN services sv ON sv.service_id = bs.service_id
        WHERE bs.booking_id = b.booking_id
      ),
      '[]'::jsonb
    ) AS services
  FROM bookings b
  JOIN users cu ON cu.user_id = b.customer_id
  JOIN homestays h ON h.homestay_id = b.homestay_id
  LEFT JOIN promotions pr ON pr.promotion_id = b.promotion_id
  LEFT JOIN booking_details bd ON bd.booking_id = b.booking_id
  LEFT JOIN rooms r ON r.room_id = bd.room_id
  LEFT JOIN room_types rt ON rt.room_type_id = r.room_type_id
`

async function resolveValidatedServices(client, services) {
  if (!services || services.length === 0) return { items: [], total: 0 }
  const requestedIds = services.map((s) => s.serviceId)
  const { rows: dbServices } = await client.query(
    'SELECT service_id, name, price, status FROM services WHERE service_id = ANY($1::int[])',
    [requestedIds],
  )
  const serviceMap = new Map(dbServices.map((s) => [s.service_id, s]))

  let total = 0
  const items = []
  for (const item of services) {
    const svc = serviceMap.get(item.serviceId)
    if (!svc) throw new AppError('Một hoặc nhiều dịch vụ không tồn tại.', 404)
    if (svc.status !== 'active') throw new AppError(`Dịch vụ "${svc.name}" hiện tạm ngừng.`, 400)
    total += Number(svc.price) * item.quantity
    items.push({
      serviceId: svc.service_id,
      quantity: item.quantity,
      priceAtBook: svc.price,
    })
  }
  return { items, total }
}

export async function createWithTransaction({
  customerId,
  roomIds,
  checkIn,
  checkOut,
  nights,
  guests,
  promotionCode,
  paymentMethod,
  services = [],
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
    const roomTotalAfterDiscount = Math.round(baseTotal * (1 - discountRate / 100) * 100) / 100

    const { items: serviceRowsToInsert, total: servicesTotal } = await resolveValidatedServices(client, services)

    const finalTotal = Math.round((roomTotalAfterDiscount + servicesTotal) * 100) / 100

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

    for (const svcItem of serviceRowsToInsert) {
      await client.query(
        `INSERT INTO booking_services (booking_id, service_id, quantity, price_at_book)
         VALUES ($1, $2, $3, $4)`,
        [bookingId, svcItem.serviceId, svcItem.quantity, svcItem.priceAtBook],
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

async function syncRoomStatusesForBooking(client, bookingId) {
  await client.query(
    `UPDATE rooms r
     SET status = CASE
       WHEN r.status = 'maintenance' THEN 'maintenance'
       WHEN EXISTS (
         SELECT 1 FROM booking_details bd
         WHERE bd.room_id = r.room_id AND bd.status = 'checked_in'
       ) THEN 'occupied'
       ELSE 'available'
     END
     WHERE r.room_id IN (
       SELECT room_id FROM booking_details WHERE booking_id = $1
     )`,
    [bookingId],
  )
}

export async function updateStatus(bookingId, status) {
  return withTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE bookings
       SET status = $2
       WHERE booking_id = $1
       RETURNING booking_id, status`,
      [bookingId, status],
    )
    if (rows[0]) {
      await syncRoomStatusesForBooking(client, bookingId)
    }
    return rows[0] || null
  })
}

export async function addServicesToBooking(bookingId, services) {
  return withTransaction(async (client) => {
    const { items, total: addedTotal } = await resolveValidatedServices(client, services)
    for (const item of items) {
      await client.query(
        `INSERT INTO booking_services (booking_id, service_id, quantity, price_at_book)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (booking_id, service_id)
         DO UPDATE SET quantity = booking_services.quantity + EXCLUDED.quantity`,
        [bookingId, item.serviceId, item.quantity, item.priceAtBook],
      )
    }

    const { rows: updatedBookings } = await client.query(
      `UPDATE bookings
       SET total_price = total_price + $2
       WHERE booking_id = $1
       RETURNING total_price`,
      [bookingId, addedTotal],
    )
    const newTotal = updatedBookings[0].total_price

    const { rows: latestPayments } = await client.query(
      'SELECT payment_id, method, status FROM payments WHERE booking_id = $1 ORDER BY payment_id DESC LIMIT 1',
      [bookingId],
    )
    const latest = latestPayments[0]
    if (latest && latest.status === 'pending') {
      await client.query('UPDATE payments SET amount = amount + $2 WHERE payment_id = $1', [latest.payment_id, addedTotal])
    } else if (latest && latest.status === 'completed' && addedTotal > 0) {
      await client.query(
        `INSERT INTO payments (booking_id, amount, method, status)
         VALUES ($1, $2, $3, 'pending')`,
        [bookingId, addedTotal, latest.method],
      )
    } else if (!latest && addedTotal > 0) {
      await client.query(
        `INSERT INTO payments (booking_id, amount, method, status)
         VALUES ($1, $2, 'cash', 'pending')`,
        [bookingId, newTotal],
      )
    }
  })
}

export async function cancelWithPaymentSync(bookingId) {
  return withTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE bookings
       SET status = 'cancelled'
       WHERE booking_id = $1
       RETURNING booking_id, status`,
      [bookingId],
    )
    await client.query(
      `UPDATE payments
       SET status = CASE
         WHEN status = 'completed' THEN 'refunded'
         WHEN status = 'pending' THEN 'failed'
         ELSE status
       END
       WHERE booking_id = $1`,
      [bookingId],
    )
    if (rows[0]) {
      await syncRoomStatusesForBooking(client, bookingId)
    }
    return rows[0] || null
  })
}

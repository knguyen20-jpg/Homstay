import { query } from '../config/db.js'

export async function findAll() {
  const { rows } = await query(
    `SELECT promotion_id, code, discount, start_date, end_date,
            (CURRENT_DATE BETWEEN start_date AND end_date) AS is_active
     FROM promotions
     ORDER BY promotion_id DESC`,
  )
  return rows
}

export async function findActive() {
  const { rows } = await query(
    `SELECT promotion_id, code, discount, start_date, end_date
     FROM promotions
     WHERE CURRENT_DATE BETWEEN start_date AND end_date
     ORDER BY discount DESC, promotion_id DESC`,
  )
  return rows
}

export async function findByCode(code) {
  const { rows } = await query(
    `SELECT promotion_id, code, discount, start_date, end_date,
            (CURRENT_DATE BETWEEN start_date AND end_date) AS is_active
     FROM promotions
     WHERE UPPER(code) = UPPER($1)`,
    [code.trim()],
  )
  return rows[0] || null
}

export async function create({ code, discount, startDate, endDate }) {
  const { rows } = await query(
    `INSERT INTO promotions (code, discount, start_date, end_date)
     VALUES (UPPER($1), $2, $3, $4)
     RETURNING *`,
    [code.trim(), discount, startDate, endDate],
  )
  return rows[0]
}

export async function update(promotionId, { code, discount, startDate, endDate }) {
  const { rows } = await query(
    `UPDATE promotions
     SET code = COALESCE(UPPER($2), code),
         discount = COALESCE($3, discount),
         start_date = COALESCE($4, start_date),
         end_date = COALESCE($5, end_date)
     WHERE promotion_id = $1
     RETURNING *`,
    [promotionId, code?.trim() ?? null, discount ?? null, startDate ?? null, endDate ?? null],
  )
  return rows[0] || null
}

export async function remove(promotionId) {
  const { rowCount } = await query('DELETE FROM promotions WHERE promotion_id = $1', [promotionId])
  return rowCount > 0
}

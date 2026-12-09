import { query } from '../config/db.js'

export async function findAll({ includeInactive = false } = {}) {
  const where = includeInactive ? '' : "WHERE status = 'active'"
  const { rows } = await query(
    `SELECT service_id, name, price, unit, description, status, created_at
     FROM services
     ${where}
     ORDER BY service_id ASC`,
  )
  return rows
}

export async function findById(serviceId) {
  const { rows } = await query(
    'SELECT service_id, name, price, unit, description, status, created_at FROM services WHERE service_id = $1',
    [serviceId],
  )
  return rows[0] || null
}

export async function create({ name, price, unit = 'lần', description = null, status = 'active' }) {
  const { rows } = await query(
    `INSERT INTO services (name, price, unit, description, status)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [name, price, unit, description, status],
  )
  return rows[0]
}

export async function update(serviceId, { name, price, unit, description, status }) {
  const { rows } = await query(
    `UPDATE services
     SET name = COALESCE($2, name),
         price = COALESCE($3, price),
         unit = COALESCE($4, unit),
         description = COALESCE($5, description),
         status = COALESCE($6, status)
     WHERE service_id = $1
     RETURNING *`,
    [serviceId, name ?? null, price ?? null, unit ?? null, description ?? null, status ?? null],
  )
  return rows[0] || null
}

export async function remove(serviceId) {
  const { rowCount } = await query('DELETE FROM services WHERE service_id = $1', [serviceId])
  return rowCount > 0
}

import { query } from '../config/db.js'

const SAFE_USER_COLUMNS = 'user_id, email, full_name, phone, role, status, created_at'

export async function findById(userId) {
  const { rows } = await query(
    `SELECT ${SAFE_USER_COLUMNS} FROM users WHERE user_id = $1`,
    [userId],
  )
  return rows[0] || null
}

export async function findByEmailWithPassword(email) {
  const { rows } = await query(
    `SELECT user_id, email, password, full_name, phone, role, status, created_at
     FROM users
     WHERE LOWER(email) = LOWER($1)`,
    [email],
  )
  return rows[0] || null
}

export async function findPasswordHashById(userId) {
  const { rows } = await query('SELECT password FROM users WHERE user_id = $1', [userId])
  return rows[0]?.password || null
}

export async function create({ email, passwordHash, fullName, phone = null, role = 'customer', status = 'active' }) {
  const { rows } = await query(
    `INSERT INTO users (email, password, full_name, phone, role, status)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING ${SAFE_USER_COLUMNS}`,
    [email, passwordHash, fullName, phone, role, status],
  )
  return rows[0]
}

export async function updateProfile(userId, { fullName, phone }) {
  const { rows } = await query(
    `UPDATE users
     SET full_name = COALESCE($2, full_name),
         phone = $3
     WHERE user_id = $1
     RETURNING ${SAFE_USER_COLUMNS}`,
    [userId, fullName, phone],
  )
  return rows[0] || null
}

export async function updatePassword(userId, passwordHash) {
  const { rowCount } = await query(
    'UPDATE users SET password = $2 WHERE user_id = $1',
    [userId, passwordHash],
  )
  return rowCount > 0
}

export async function findAll({ role, status, search } = {}) {
  const conditions = []
  const params = []

  if (role) {
    params.push(role)
    conditions.push(`role = $${params.length}`)
  }
  if (status) {
    params.push(status)
    conditions.push(`status = $${params.length}`)
  }
  if (search) {
    params.push(`%${search}%`)
    conditions.push(`(full_name ILIKE $${params.length} OR email ILIKE $${params.length})`)
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const { rows } = await query(
    `SELECT ${SAFE_USER_COLUMNS} FROM users ${where} ORDER BY created_at DESC, user_id DESC`,
    params,
  )
  return rows
}

export async function updateByAdmin(userId, { fullName, email, phone, role, status, passwordHash }) {
  const { rows } = await query(
    `UPDATE users
     SET full_name = COALESCE($2, full_name),
         email = COALESCE($3, email),
         phone = $4,
         role = COALESCE($5, role),
         status = COALESCE($6, status),
         password = COALESCE($7, password)
     WHERE user_id = $1
     RETURNING ${SAFE_USER_COLUMNS}`,
    [
      userId,
      fullName ?? null,
      email ?? null,
      phone,
      role ?? null,
      status ?? null,
      passwordHash ?? null,
    ],
  )
  return rows[0] || null
}

export async function remove(userId) {
  const { rowCount } = await query('DELETE FROM users WHERE user_id = $1', [userId])
  return rowCount > 0
}

import * as serviceModel from '../models/service.model.js'
import { AppError } from '../utils/errors.js'
import { requireNonEmptyString, requirePositiveInt, validateEnum } from '../utils/validators.js'

const SERVICE_STATUSES = ['active', 'inactive']

export async function listServices(queryParams = {}, currentUser = null) {
  const isPrivileged = currentUser && (currentUser.role === 'admin' || currentUser.role === 'staff')
  const includeInactive = isPrivileged && queryParams.includeInactive === 'true'
  return serviceModel.findAll({ includeInactive })
}

export async function createService(payload) {
  const name = requireNonEmptyString(payload.name, 'Tên dịch vụ', { min: 2, max: 120 })
  const price = Number(payload.price)
  if (!Number.isFinite(price) || price < 0) {
    throw new AppError('Giá dịch vụ phải lớn hơn hoặc bằng 0.', 400)
  }
  const unit = payload.unit ? requireNonEmptyString(payload.unit, 'Đơn vị tính', { min: 1, max: 40 }) : 'lần'
  const description = payload.description ? String(payload.description).trim() : null
  const status = payload.status ? validateEnum(payload.status, SERVICE_STATUSES, 'Trạng thái') : 'active'

  return serviceModel.create({ name, price, unit, description, status })
}

export async function updateService(serviceId, payload) {
  const id = requirePositiveInt(serviceId, 'serviceId')
  const existing = await serviceModel.findById(id)
  if (!existing) throw new AppError('Không tìm thấy dịch vụ.', 404)

  let price
  if (payload.price !== undefined) {
    price = Number(payload.price)
    if (!Number.isFinite(price) || price < 0) {
      throw new AppError('Giá dịch vụ phải lớn hơn hoặc bằng 0.', 400)
    }
  }

  return serviceModel.update(id, {
    name: payload.name !== undefined ? requireNonEmptyString(payload.name, 'Tên dịch vụ', { min: 2, max: 120 }) : undefined,
    price,
    unit: payload.unit !== undefined ? requireNonEmptyString(payload.unit, 'Đơn vị tính', { min: 1, max: 40 }) : undefined,
    description: payload.description !== undefined ? (payload.description ? String(payload.description).trim() : null) : undefined,
    status: payload.status !== undefined ? validateEnum(payload.status, SERVICE_STATUSES, 'Trạng thái') : undefined,
  })
}

export async function deleteService(serviceId) {
  const id = requirePositiveInt(serviceId, 'serviceId')
  const existing = await serviceModel.findById(id)
  if (!existing) throw new AppError('Không tìm thấy dịch vụ.', 404)

  try {
    await serviceModel.remove(id)
  } catch (err) {
    if (err.code === '23503' || err.code === '23001') {
      throw new AppError(
        'Dịch vụ này đã có trong đơn đặt phòng, bạn có thể tạm ngừng thay vì xóa.',
        400,
      )
    }
    throw err
  }
}

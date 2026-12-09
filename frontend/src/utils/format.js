export function formatPrice(value) {
  return `${new Intl.NumberFormat('vi-VN').format(Number(value || 0))}đ`
}

export function formatDate(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10)
  return d.toLocaleDateString('vi-VN')
}

export function statusLabel(status) {
  const labels = {
    available: 'Còn phòng',
    booked: 'Đã đặt',
    occupied: 'Đang ở',
    maintenance: 'Bảo trì',
  }
  return labels[status] ?? status
}

export function bookingStatusLabel(status) {
  const labels = {
    pending: 'Chờ xác nhận',
    confirmed: 'Đã xác nhận',
    checked_in: 'Đã nhận phòng',
    completed: 'Hoàn thành',
    cancelled: 'Đã hủy',
  }
  return labels[status] ?? status
}

export function paymentMethodLabel(method) {
  const labels = {
    cash: 'Tiền mặt',
    bank_transfer: 'Chuyển khoản',
    momo: 'MoMo',
    vnpay: 'VNPay',
  }
  return labels[method] ?? method
}

export function paymentStatusLabel(status) {
  const labels = {
    pending: 'Chờ thanh toán',
    completed: 'Đã thanh toán',
    refunded: 'Đã hoàn tiền',
    failed: 'Thất bại',
  }
  return labels[status] ?? status
}

export function todayIsoDate() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function nightsBetween(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0
  const start = new Date(`${checkIn}T00:00:00`)
  const end = new Date(`${checkOut}T00:00:00`)
  const nights = Math.round((end - start) / 86400000)
  return nights > 0 ? nights : 0
}

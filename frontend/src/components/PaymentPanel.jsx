import { useState } from 'react'
import { bookingApi } from '../api/bookingApi.js'
import {
  bookingStatusLabel,
  formatDate,
  formatPrice,
  nightsBetween,
  paymentMethodLabel,
  paymentStatusLabel,
} from '../utils/format.js'
import './PaymentPanel.css'

const METHODS = [
  { id: 'bank_transfer', title: 'Chuyển khoản QR', desc: 'VietQR 24/7' },
  { id: 'momo', title: 'Ví MoMo', desc: 'Quét mã nhanh' },
  { id: 'vnpay', title: 'VNPay', desc: 'Thẻ / QR Pay' },
  { id: 'cash', title: 'Tiền mặt', desc: 'Trả khi nhận phòng' },
]

const ONLINE_INFO = {
  bank_transfer: { provider: 'Vietcombank', account: '1028889999', holder: 'HOMESTAY NHA BONG' },
  momo: { provider: 'Ví MoMo', account: '0901888999', holder: 'HOMESTAY NHA BONG' },
  vnpay: { provider: 'Cổng VNPay QR', account: 'NHABONG.VNPAY', holder: 'HOMESTAY NHA BONG' },
}

export default function PaymentPanel({ booking, onUpdated, readOnly = false }) {
  const initialMethod = booking.payment?.method || 'bank_transfer'
  const [method, setMethod] = useState(initialMethod)
  const [submitting, setSubmitting] = useState(false)
  const [copiedKey, setCopiedKey] = useState('')
  const [qrFailed, setQrFailed] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const paymentStatus = booking.payment?.status || 'pending'
  const isPaid = paymentStatus === 'completed'
  const isCancelled = booking.status === 'cancelled'
  const canPay = !readOnly && !isPaid && !isCancelled && ['pending', 'confirmed', 'checked_in'].includes(booking.status)
  const isOnline = method !== 'cash'
  const transferCode = `NHABONG ${booking.booking_id}`
  const totalAmount = Math.round(Number(booking.total_price || 0))
  const payableAmount = booking.payment?.amount != null ? Math.round(Number(booking.payment.amount)) : totalAmount
  const services = booking.services || []
  const nights = nightsBetween(
    String(booking.check_in).slice(0, 10),
    String(booking.check_out).slice(0, 10),
  )

  const qrUrl = `https://img.vietqr.io/image/970436-1028889999-compact2.png?amount=${payableAmount}&addInfo=${encodeURIComponent(transferCode)}&accountName=${encodeURIComponent('HOMESTAY NHA BONG')}`
  const info = ONLINE_INFO[method] || ONLINE_INFO.bank_transfer

  async function handleCopy(label, text) {
    try {
      await navigator.clipboard.writeText(String(text))
      setCopiedKey(label)
      setTimeout(() => setCopiedKey(''), 1800)
    } catch {
      setCopiedKey('')
    }
  }

  async function handleSwitchMethod(nextMethod) {
    setMethod(nextMethod)
    setError('')
    setNotice('')
    if (!canPay || booking.payment?.method === nextMethod) return
    setSubmitting(true)
    try {
      const res = await bookingApi.pay(booking.booking_id, { method: nextMethod })
      onUpdated?.(res.data)
      setNotice(`Đã chuyển sang phương thức ${paymentMethodLabel(nextMethod)}.`)
    } catch (err) {
      setError(err.message || 'Không thể đổi phương thức thanh toán.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleConfirmOnlinePayment() {
    setError('')
    setNotice('')
    setSubmitting(true)
    try {
      const res = await bookingApi.pay(booking.booking_id, { method, confirmPaid: true })
      onUpdated?.(res.data)
      setNotice('Thanh toán thành công! Đơn đặt phòng đã được xác nhận.')
    } catch (err) {
      setError(err.message || 'Không thể xác nhận thanh toán.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="pay-panel">
      <div className="pay-head">
        <strong>{readOnly ? `Hóa đơn đặt phòng #${booking.booking_id}` : `Phiếu đặt phòng #${booking.booking_id}`}</strong>
        <span className="badge">
          {bookingStatusLabel(booking.status)} · {paymentStatusLabel(paymentStatus)}
        </span>
      </div>

      <div className="pay-summary">
        {booking.customer_name && (
          <div className="pay-row">
            <span>Khách hàng</span>
            <span>
              {booking.customer_name}
              {booking.customer_phone ? ` · ${booking.customer_phone}` : ''}
              {booking.customer_email ? ` (${booking.customer_email})` : ''}
            </span>
          </div>
        )}
        {booking.created_at && (
          <div className="pay-row">
            <span>Ngày xuất đơn</span>
            <span>{formatDate(booking.created_at)}</span>
          </div>
        )}
        <div className="pay-row">
          <span>Chỗ nghỉ</span>
          <span>
            {booking.homestay_name} ({booking.homestay_city})
          </span>
        </div>
        <div className="pay-row">
          <span>Phòng</span>
          <span>
            {(booking.rooms || [])
              .map((r) => `${r.room_name} (${r.room_type} · ${formatPrice(r.price_at_book)}/đêm)`)
              .join(', ')}
          </span>
        </div>
        <div className="pay-row">
          <span>Nhận phòng</span>
          <span>14:00 · {formatDate(booking.check_in)}</span>
        </div>
        <div className="pay-row">
          <span>Trả phòng</span>
          <span>12:00 · {formatDate(booking.check_out)}</span>
        </div>
        {nights > 0 && (
          <div className="pay-row">
            <span>Thời gian lưu trú</span>
            <span>{nights} đêm</span>
          </div>
        )}
        {booking.promotion_code && (
          <div className="pay-row">
            <span>Ưu đãi áp dụng</span>
            <span>
              {booking.promotion_code} (-{Number(booking.promotion_discount)}%)
            </span>
          </div>
        )}
        {services.map((s) => (
          <div key={s.booking_service_id || s.service_id} className="pay-row">
            <span>
              Dịch vụ: {s.name}
              {s.quantity > 1 ? ` (×${s.quantity} ${s.unit})` : ` (${s.unit})`}
            </span>
            <span>{formatPrice(Number(s.price_at_book) * Number(s.quantity))}</span>
          </div>
        ))}
        <div className="pay-row">
          <span>Phương thức</span>
          <span>{paymentMethodLabel(booking.payment?.method || method)}</span>
        </div>
        {booking.payment?.payment_id && (
          <div className="pay-row">
            <span>Mã giao dịch</span>
            <span>#PAY-{booking.payment.payment_id}</span>
          </div>
        )}
        {booking.payment?.paid_at && (
          <div className="pay-row">
            <span>Thời điểm thanh toán</span>
            <span>{formatDate(booking.payment.paid_at)}</span>
          </div>
        )}
        <div className="pay-row pay-total">
          <span>Tổng hóa đơn</span>
          <span>{formatPrice(totalAmount)}</span>
        </div>
        {!isPaid && payableAmount > 0 && payableAmount !== totalAmount && (
          <div className="pay-row">
            <span>Cần thanh toán thêm</span>
            <strong>{formatPrice(payableAmount)}</strong>
          </div>
        )}
      </div>

      {canPay && (
        <>
          <div className="pay-methods" role="radiogroup" aria-label="Chọn phương thức thanh toán">
            {METHODS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={method === item.id ? 'pay-method-btn is-on' : 'pay-method-btn'}
                onClick={() => handleSwitchMethod(item.id)}
                disabled={submitting}
              >
                <strong>{item.title}</strong>
                <small>{item.desc}</small>
              </button>
            ))}
          </div>

          {isOnline ? (
            <div className="pay-qr-box">
              {!qrFailed ? (
                <img
                  className="pay-qr-img"
                  src={qrUrl}
                  alt={`Mã QR thanh toán đơn ${booking.booking_id}`}
                  onError={() => setQrFailed(true)}
                />
              ) : (
                <div className="pay-qr-fallback">
                  Quét / chuyển khoản theo thông tin bên cạnh
                </div>
              )}

              <div className="pay-bank-info">
                <p>
                  <strong>{info.provider}</strong> · {info.holder}
                </p>
                <div className="pay-copy-line">
                  <span>TK: <strong>{info.account}</strong></span>
                  <button type="button" className="copy-chip" onClick={() => handleCopy('acc', info.account)}>
                    {copiedKey === 'acc' ? 'Đã chép' : 'Sao chép'}
                  </button>
                </div>
                <div className="pay-copy-line">
                  <span>Số tiền: <strong>{formatPrice(payableAmount)}</strong></span>
                  <button type="button" className="copy-chip" onClick={() => handleCopy('amt', payableAmount)}>
                    {copiedKey === 'amt' ? 'Đã chép' : 'Sao chép'}
                  </button>
                </div>
                <div className="pay-copy-line">
                  <span>Nội dung: <strong>{transferCode}</strong></span>
                  <button type="button" className="copy-chip" onClick={() => handleCopy('ref', transferCode)}>
                    {copiedKey === 'ref' ? 'Đã chép' : 'Sao chép'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <p className="form-note">
              Bạn sẽ thanh toán {formatPrice(payableAmount)} bằng tiền mặt tại homestay.
            </p>
          )}

          {error && <p className="form-error">{error}</p>}
          {notice && <div className="form-success">{notice}</div>}

          {isOnline && (
            <button
              type="button"
              className="btn btn-dark btn-block"
              onClick={handleConfirmOnlinePayment}
              disabled={submitting}
            >
              {submitting ? 'Đang xác nhận...' : 'Tôi đã thanh toán'}
            </button>
          )}
        </>
      )}

      {(isPaid || readOnly) && (
        <div className="item-actions">
          <button type="button" className="btn btn-line btn-sm" onClick={() => window.print()}>
            {readOnly ? 'In hóa đơn' : 'In phiếu đặt phòng'}
          </button>
        </div>
      )}
    </div>
  )
}

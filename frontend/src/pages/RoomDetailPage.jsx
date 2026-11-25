import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { bookingApi } from '../api/bookingApi.js'
import { promotionApi } from '../api/promotionApi.js'
import { reviewApi } from '../api/reviewApi.js'
import { roomApi } from '../api/roomApi.js'
import { useAuth } from '../context/AuthContext.jsx'
import { formatDate, formatPrice, nightsBetween, statusLabel } from '../utils/format.js'
import { mapRoomFromApi } from '../utils/mappers.js'
import './RoomDetailPage.css'

export default function RoomDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [room, setRoom] = useState(null)
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [photo, setPhoto] = useState(0)
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [guests, setGuests] = useState(1)
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [promoCode, setPromoCode] = useState('')
  const [appliedPromo, setAppliedPromo] = useState(null)
  const [promoMsg, setPromoMsg] = useState('')

  const [availability, setAvailability] = useState(null)
  const [checkingAvail, setCheckingAvail] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [bookingResult, setBookingResult] = useState(null)

  const [seenId, setSeenId] = useState(id)
  if (id !== seenId) {
    setSeenId(id)
    setPhoto(0)
    setBookingResult(null)
    setError('')
    setCheckIn('')
    setCheckOut('')
    setGuests(1)
    setPromoCode('')
    setAppliedPromo(null)
    setPromoMsg('')
    setAvailability(null)
  }

  useEffect(() => {
    let active = true
    setLoading(true)
    setLoadError('')

    async function loadRoom() {
      try {
        const [roomRes, reviewRes] = await Promise.all([
          roomApi.detail(id),
          reviewApi.byRoom(id).catch(() => ({ data: [] })),
        ])
        if (!active) return
        const mapped = mapRoomFromApi(roomRes.data)
        setRoom(mapped)
        setReviews(reviewRes.data || [])
        document.title = `Phòng ${mapped.name} — Mộc Stay`
      } catch (err) {
        if (!active) return
        setRoom(null)
        setLoadError(err.message || 'Không tìm thấy phòng này.')
        document.title = 'Không tìm thấy phòng — Mộc Stay'
      } finally {
        if (active) setLoading(false)
      }
    }

    loadRoom()
    return () => {
      active = false
    }
  }, [id])

  const nights = nightsBetween(checkIn, checkOut)

  useEffect(() => {
    if (!room || !checkIn || !checkOut || nights <= 0) {
      setAvailability(null)
      return
    }
    let active = true
    setCheckingAvail(true)
    roomApi
      .checkAvailability(room.id, { checkIn, checkOut })
      .then((res) => {
        if (active) setAvailability(res.data)
      })
      .catch(() => {
        if (active) setAvailability(null)
      })
      .finally(() => {
        if (active) setCheckingAvail(false)
      })
    return () => {
      active = false
    }
  }, [room, checkIn, checkOut, nights])

  if (loading) {
    return (
      <section className="container missing">
        <p className="eyebrow">Phòng</p>
        <p>Đang tải thông tin phòng...</p>
      </section>
    )
  }

  if (!room) {
    return (
      <section className="container missing">
        <p className="eyebrow">Phòng</p>
        <h1>{loadError || 'Không tìm thấy phòng này.'}</h1>
        <Link to="/rooms" className="btn btn-dark">
          Về danh sách phòng
        </Link>
      </section>
    )
  }

  const baseTotal = nights * room.price
  const discountRate = appliedPromo ? Number(appliedPromo.discount) : 0
  const total = Math.round(baseTotal * (1 - discountRate / 100))

  async function handleApplyPromo() {
    if (!promoCode.trim()) {
      setAppliedPromo(null)
      setPromoMsg('')
      return
    }
    setPromoMsg('')
    try {
      const res = await promotionApi.validate(promoCode.trim())
      setAppliedPromo(res.data)
      setPromoMsg(`Áp dụng mã ${res.data.code}: giảm ${Number(res.data.discount)}%.`)
    } catch (err) {
      setAppliedPromo(null)
      setPromoMsg(err.message || 'Mã khuyến mãi không hợp lệ.')
    }
  }

  async function onSubmit(event) {
    event.preventDefault()
    if (!user) {
      navigate('/login', { state: { from: `/rooms/${room.id}` } })
      return
    }
    if (!checkIn || !checkOut) {
      setError('Chọn ngày nhận và ngày trả phòng.')
      return
    }
    if (nights <= 0) {
      setError('Ngày trả phòng cần sau ngày nhận phòng.')
      return
    }
    if (guests < 1 || guests > room.capacity) {
      setError(`Phòng này nhận tối đa ${room.capacity} khách.`)
      return
    }
    if (availability && !availability.available) {
      setError('Phòng đã được đặt trong khoảng thời gian này.')
      return
    }

    setError('')
    setSubmitting(true)
    try {
      const res = await bookingApi.create({
        roomId: room.id,
        checkIn,
        checkOut,
        guests,
        promotionCode: appliedPromo ? appliedPromo.code : promoCode.trim() || undefined,
        paymentMethod,
      })
      setBookingResult(res.data)
    } catch (err) {
      setError(err.message || 'Không thể tạo đơn đặt phòng.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="detail">
      <div className="container">
        <p className="crumb">
          <Link to="/rooms">Phòng</Link>
          <span>/</span>
          {room.homestay.city}
          <span>/</span>
          {room.name}
        </p>

        <div className="detail-layout">
          <div className="detail-copy">
            <p className="eyebrow">{room.type}</p>
            <h1>Phòng {room.name}</h1>
            <p className="detail-place">
              {room.homestay.name} · {room.homestay.address}, {room.homestay.district}, {room.homestay.city}
            </p>

            <div className="gallery">
              <img src={room.images[photo]} alt={`Hình ${photo + 1} của phòng ${room.name}`} />
              <div className="thumbs">
                {room.images.map((src, index) => (
                  <button
                    key={`${room.id}-${index}`}
                    type="button"
                    className={index === photo ? 'is-on' : ''}
                    onClick={() => setPhoto(index)}
                    aria-label={`Xem hình ${index + 1}`}
                  >
                    <img src={src} alt="" />
                  </button>
                ))}
              </div>
            </div>

            <p className="detail-text">{room.description}</p>
            <p className="detail-text">{room.homestay.description}</p>

            <h2>Tiện nghi</h2>
            <ul className="amenity-list">
              {room.amenities.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>

            <h2>Đánh giá từ khách</h2>
            {reviews.length === 0 ? (
              <p className="detail-text">Chưa có đánh giá nào cho phòng này.</p>
            ) : (
              <div className="review-list">
                {reviews.map((rv) => (
                  <article key={rv.review_id} className="review-item">
                    <div className="review-head">
                      <strong>{rv.customer_name}</strong>
                      <span>
                        {rv.rating}/5 ★ · {formatDate(rv.created_at)}
                      </span>
                    </div>
                    {rv.comment && <p className="review-comment">{rv.comment}</p>}
                  </article>
                ))}
              </div>
            )}
          </div>

          <aside className="book-card">
            <p className="book-price">
              {formatPrice(room.price)}
              <span> / đêm</span>
            </p>
            <p className="book-status">{statusLabel(room.status)}</p>
            <p className="book-cap">Tối đa {room.capacity} khách</p>

            {bookingResult ? (
              <div className="form-success">
                <p>
                  Đặt phòng thành công! Mã đơn #{bookingResult.booking_id}, tổng thanh toán{' '}
                  <strong>{formatPrice(bookingResult.total_price)}</strong>.
                </p>
                <p className="form-note">
                  Trạng thái đơn đang chờ xác nhận. Bạn có thể xem chi tiết tại trang cá nhân.
                </p>
                <div style={{ marginTop: 12 }}>
                  <Link to="/profile" className="btn btn-dark btn-block">
                    Xem đơn đặt phòng của tôi
                  </Link>
                </div>
              </div>
            ) : (
              <form className="book-form" onSubmit={onSubmit}>
                <label className="field">
                  <span>Nhận phòng</span>
                  <input type="date" value={checkIn} onChange={(event) => setCheckIn(event.target.value)} />
                </label>
                <label className="field">
                  <span>Trả phòng</span>
                  <input type="date" value={checkOut} onChange={(event) => setCheckOut(event.target.value)} />
                </label>
                <label className="field">
                  <span>Số khách</span>
                  <input
                    type="number"
                    min="1"
                    max={room.capacity}
                    value={guests}
                    onChange={(event) => setGuests(Number(event.target.value))}
                  />
                </label>

                <label className="field">
                  <span>Phương thức thanh toán</span>
                  <select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
                    <option value="cash">Tiền mặt khi nhận phòng</option>
                    <option value="bank_transfer">Chuyển khoản ngân hàng</option>
                    <option value="momo">Ví MoMo</option>
                    <option value="vnpay">VNPay</option>
                  </select>
                </label>

                <div className="field">
                  <span>Mã khuyến mãi (nếu có)</span>
                  <div className="promo-row">
                    <input
                      type="text"
                      placeholder="VD: WELCOME5"
                      value={promoCode}
                      onChange={(event) => setPromoCode(event.target.value)}
                    />
                    <button type="button" className="btn btn-line" onClick={handleApplyPromo}>
                      Áp dụng
                    </button>
                  </div>
                </div>
                {promoMsg && <p className="form-note">{promoMsg}</p>}

                {checkingAvail && <p className="form-note">Đang kiểm tra lịch trống...</p>}
                {availability && !checkingAvail && (
                  <p className={availability.available ? 'form-note' : 'form-error'}>
                    {availability.available
                      ? 'Phòng còn trống trong khoảng thời gian đã chọn.'
                      : 'Phòng không còn trống trong khoảng thời gian này.'}
                  </p>
                )}

                {nights > 0 && (
                  <p className="estimate">
                    {nights} đêm · {formatPrice(total)}
                    {discountRate > 0 ? ` (đã giảm ${discountRate}%)` : ''}
                  </p>
                )}
                {error && <p className="form-error">{error}</p>}

                <button
                  type="submit"
                  className="btn btn-dark btn-block"
                  disabled={submitting || (availability && !availability.available)}
                >
                  {submitting
                    ? 'Đang xử lý đặt phòng...'
                    : user
                      ? 'Đặt phòng ngay'
                      : 'Đăng nhập để đặt phòng'}
                </button>
              </form>
            )}
          </aside>
        </div>
      </div>
    </section>
  )
}

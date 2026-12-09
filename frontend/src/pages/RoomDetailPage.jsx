import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { bookingApi } from '../api/bookingApi.js'
import { promotionApi } from '../api/promotionApi.js'
import { reviewApi } from '../api/reviewApi.js'
import { roomApi } from '../api/roomApi.js'
import { serviceApi } from '../api/serviceApi.js'
import PaymentPanel from '../components/PaymentPanel.jsx'
import ReviewComposer from '../components/ReviewComposer.jsx'
import { useAuth } from '../context/useAuth.js'
import { useFavorites } from '../utils/favorites.js'
import { formatDate, formatPrice, nightsBetween, statusLabel, todayIsoDate } from '../utils/format.js'
import { mapRoomFromApi } from '../utils/mappers.js'
import './RoomDetailPage.css'

const BOOKING_METHODS = [
  { id: 'bank_transfer', title: 'Chuyển khoản QR', desc: 'VietQR 24/7' },
  { id: 'momo', title: 'Ví MoMo', desc: 'Quét mã nhanh' },
  { id: 'vnpay', title: 'VNPay', desc: 'Thẻ / QR Pay' },
  { id: 'cash', title: 'Tiền mặt', desc: 'Trả khi nhận phòng' },
]

export default function RoomDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, loading: authLoading } = useAuth()
  const { isFavorite, toggleFavorite } = useFavorites()

  const [detailState, setDetailState] = useState({
    loadedId: null,
    room: null,
    siblingRooms: [],
    reviews: [],
    bookedDates: [],
    services: [],
    loadError: '',
  })

  const [photo, setPhoto] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [guests, setGuests] = useState(1)
  const [extraRoomIds, setExtraRoomIds] = useState([])
  const [paymentMethod, setPaymentMethod] = useState('bank_transfer')
  const [selectedServices, setSelectedServices] = useState({})
  const [promoCode, setPromoCode] = useState('')
  const [appliedPromo, setAppliedPromo] = useState(null)
  const [promoMsg, setPromoMsg] = useState('')

  const [availabilityState, setAvailabilityState] = useState({ key: '', data: null })
  const [completedBookings, setCompletedBookings] = useState([])
  const [reviewSuccess, setReviewSuccess] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [bookingResult, setBookingResult] = useState(null)

  const [seenId, setSeenId] = useState(id)
  if (id !== seenId) {
    setSeenId(id)
    setPhoto(0)
    setLightboxOpen(false)
    setBookingResult(null)
    setReviewSuccess('')
    setError('')
    setCheckIn('')
    setCheckOut('')
    setGuests(1)
    setExtraRoomIds([])
    setSelectedServices({})
    setPromoCode('')
    setAppliedPromo(null)
    setPromoMsg('')
  }

  useEffect(() => {
    let active = true
    Promise.all([
      roomApi.detail(id),
      reviewApi.byRoom(id).catch(() => ({ data: [] })),
      roomApi.bookedDates(id).catch(() => ({ data: [] })),
      serviceApi.list().catch(() => ({ data: [] })),
    ])
      .then(async ([roomRes, reviewRes, datesRes, serviceRes]) => {
        if (!active) return
        const mapped = mapRoomFromApi(roomRes.data)
        const stayRoomsRes = await roomApi
          .list({ homestayId: mapped.homestay.id })
          .catch(() => ({ data: [] }))
        if (!active) return
        const siblings = (stayRoomsRes.data || [])
          .map(mapRoomFromApi)
          .filter((r) => r.id !== mapped.id && r.status !== 'maintenance')

        setDetailState({
          loadedId: id,
          room: mapped,
          siblingRooms: siblings,
          reviews: reviewRes.data || [],
          bookedDates: datesRes.data || [],
          services: serviceRes.data || [],
          loadError: '',
        })
        document.title = `Phòng ${mapped.name} — Homestay Nhà Bống`
      })
      .catch((err) => {
        if (!active) return
        setDetailState({
          loadedId: id,
          room: null,
          siblingRooms: [],
          reviews: [],
          bookedDates: [],
          services: [],
          loadError: err.message || 'Không tìm thấy phòng này.',
        })
        document.title = 'Không tìm thấy phòng — Homestay Nhà Bống'
      })

    return () => {
      active = false
    }
  }, [id])

  const today = todayIsoDate()
  const nights = nightsBetween(checkIn, checkOut)
  const room = detailState.loadedId === id ? detailState.room : null
  const siblingRooms = detailState.loadedId === id ? detailState.siblingRooms : []
  const reviews = detailState.loadedId === id ? detailState.reviews : []
  const bookedDates = detailState.loadedId === id ? detailState.bookedDates : []
  const servicesList = detailState.loadedId === id ? detailState.services : []
  const loading = detailState.loadedId !== id
  const loadError = detailState.loadedId === id ? detailState.loadError : ''

  const selectedRooms = room
    ? [room, ...siblingRooms.filter((r) => extraRoomIds.includes(r.id))]
    : []
  const selectedRoomKey = selectedRooms.map((r) => r.id).join(',')
  const availKey =
    room && checkIn && checkOut && nights > 0 ? `${selectedRoomKey}:${checkIn}:${checkOut}` : ''

  useEffect(() => {
    if (!availKey || !room) return undefined
    let active = true
    const ids = selectedRoomKey.split(',').map(Number).filter(Boolean)
    Promise.all(ids.map((rid) => roomApi.checkAvailability(rid, { checkIn, checkOut })))
      .then((results) => {
        if (!active) return
        const allOk = results.every((r) => r.data?.available)
        const unavailableRoom = results.find((r) => !r.data?.available)?.data
        setAvailabilityState({
          key: availKey,
          data: {
            available: allOk,
            unavailableName: unavailableRoom?.roomName || '',
          },
        })
      })
      .catch(() => {
        if (active) setAvailabilityState({ key: availKey, data: null })
      })
    return () => {
      active = false
    }
  }, [availKey, room, selectedRoomKey, checkIn, checkOut])

  useEffect(() => {
    if (!lightboxOpen || !room?.images?.length) return undefined
    const totalImgs = room.images.length
    function handleKey(event) {
      if (event.key === 'Escape') setLightboxOpen(false)
      if (event.key === 'ArrowRight') setPhoto((curr) => (curr + 1) % totalImgs)
      if (event.key === 'ArrowLeft') setPhoto((curr) => (curr - 1 + totalImgs) % totalImgs)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [lightboxOpen, room])

  useEffect(() => {
    if (!user || user.role !== 'customer') return undefined
    let active = true
    bookingApi
      .myBookings({ status: 'completed' })
      .then((res) => {
        if (active) setCompletedBookings(res.data || [])
      })
      .catch(() => {
        if (active) setCompletedBookings([])
      })
    return () => {
      active = false
    }
  }, [user, id])

  const checkingAvail = Boolean(availKey) && availabilityState.key !== availKey
  const availability = availKey && availabilityState.key === availKey ? availabilityState.data : null

  if (!authLoading && (user?.role === 'admin' || user?.role === 'staff')) {
    return <Navigate to="/admin?tab=rooms" replace />
  }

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

  const totalCapacity = selectedRooms.reduce((sum, r) => sum + Number(r.capacity || 0), 0)
  const nightlyTotal = selectedRooms.reduce((sum, r) => sum + Number(r.price || 0), 0)
  const baseTotal = nights * nightlyTotal
  const discountRate = appliedPromo ? Number(appliedPromo.discount) : 0
  const discountAmount = Math.round(baseTotal * (discountRate / 100))
  const pickedServices = servicesList.filter((s) => Number(selectedServices[s.service_id] || 0) > 0)
  const servicesTotal = pickedServices.reduce(
    (sum, s) => sum + Number(s.price) * Number(selectedServices[s.service_id] || 0),
    0,
  )
  const total = baseTotal - discountAmount + servicesTotal
  const saved = isFavorite(room.id)
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, rv) => sum + Number(rv.rating || 0), 0) / reviews.length).toFixed(1)
      : null
  const eligibleRoomBooking =
    user?.role === 'customer'
      ? completedBookings.find(
          (b) => !b.review && (b.rooms || []).some((r) => Number(r.room_id) === Number(room.id)),
        )
      : null

  async function handleRoomReviewSubmit({ rating, comment }) {
    if (!eligibleRoomBooking) return
    await reviewApi.create({
      bookingId: eligibleRoomBooking.booking_id,
      rating,
      comment,
    })
    setReviewSuccess('Cảm ơn bạn đã chia sẻ đánh giá về kỳ nghỉ tại phòng này!')
    const [revRes, compRes] = await Promise.all([
      reviewApi.byRoom(id).catch(() => ({ data: reviews })),
      bookingApi.myBookings({ status: 'completed' }).catch(() => ({ data: [] })),
    ])
    setDetailState((prev) => ({ ...prev, reviews: revRes.data || [] }))
    setCompletedBookings(compRes.data || [])
  }

  function toggleExtraRoom(roomId) {
    setExtraRoomIds((prev) =>
      prev.includes(roomId) ? prev.filter((item) => item !== roomId) : [...prev, roomId],
    )
  }

  function toggleService(serviceId) {
    setSelectedServices((prev) => {
      if (prev[serviceId]) {
        const next = { ...prev }
        delete next[serviceId]
        return next
      }
      return { ...prev, [serviceId]: 1 }
    })
  }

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
    if (user.role === 'admin' || user.role === 'staff') {
      setError('Tài khoản quản trị / nhân viên không thể tự đặt phòng.')
      return
    }
    if (!checkIn || !checkOut) {
      setError('Chọn ngày nhận và ngày trả phòng.')
      return
    }
    if (checkIn < today) {
      setError('Ngày nhận phòng không được ở trong quá khứ.')
      return
    }
    if (nights <= 0) {
      setError('Ngày trả phòng cần sau ngày nhận phòng.')
      return
    }
    if (guests < 1 || guests > totalCapacity) {
      setError(`Số phòng đã chọn nhận tối đa ${totalCapacity} khách.`)
      return
    }
    if (availability && !availability.available) {
      setError('Một hoặc nhiều phòng đã chọn không còn trống trong khoảng thời gian này.')
      return
    }

    setError('')
    setSubmitting(true)
    try {
      const res = await bookingApi.create({
        roomIds: selectedRooms.map((r) => r.id),
        checkIn,
        checkOut,
        guests,
        promotionCode: appliedPromo ? appliedPromo.code : promoCode.trim() || undefined,
        paymentMethod,
        services: pickedServices.map((s) => ({
          serviceId: s.service_id,
          quantity: Number(selectedServices[s.service_id]),
        })),
      })
      setBookingResult(res.data)
      roomApi
        .bookedDates(room.id)
        .then((datesRes) => {
          setDetailState((prev) => ({ ...prev, bookedDates: datesRes.data || [] }))
        })
        .catch(() => {})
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
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <p className="eyebrow" style={{ margin: 0 }}>{room.type}</p>
              <button
                type="button"
                className={saved ? 'btn btn-dark btn-sm' : 'btn btn-line btn-sm'}
                onClick={() => toggleFavorite(room.id)}
              >
                {saved ? '♥ Đã lưu phòng' : '♡ Lưu phòng'}
              </button>
            </div>
            <h1>Phòng {room.name}</h1>
            <p className="detail-place">
              {room.homestay.name} · {room.homestay.address}, {room.homestay.district}, {room.homestay.city}
            </p>

            <div className="gallery">
              <button
                type="button"
                className="gallery-main-btn"
                onClick={() => setLightboxOpen(true)}
                aria-label="Phóng to ảnh phòng"
              >
                <img src={room.images[photo]} alt={`Hình ${photo + 1} của phòng ${room.name}`} />
                <span className="gallery-zoom-tag">Phóng to ({photo + 1}/{room.images.length})</span>
              </button>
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

            <h2>
              Đánh giá từ khách{avgRating ? ` · ${avgRating}/5 ★ (${reviews.length})` : ''}
            </h2>
            {reviewSuccess && <div className="form-success" style={{ marginTop: 12 }}>{reviewSuccess}</div>}
            {eligibleRoomBooking ? (
              <ReviewComposer
                title={`Bạn đã lưu trú (${formatDate(eligibleRoomBooking.check_in)} → ${formatDate(eligibleRoomBooking.check_out)}) — chia sẻ trải nghiệm:`}
                onSubmit={handleRoomReviewSubmit}
              />
            ) : (
              !user && (
                <p className="detail-text">
                  Khách hàng đã hoàn tất lưu trú có thể viết đánh giá ngay tại đây hoặc trong trang cá nhân.
                </p>
              )
            )}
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
              {formatPrice(nightlyTotal)}
              <span> / đêm{selectedRooms.length > 1 ? ` (${selectedRooms.length} phòng)` : ''}</span>
            </p>
            <p className="book-status">{statusLabel(room.status)}</p>
            <p className="book-cap">Tối đa {totalCapacity} khách · Nhận phòng 14:00, trả 12:00</p>

            {bookedDates.length > 0 && !bookingResult && (
              <div className="booked-box">
                <p>Lịch phòng {room.name} đã có khách giữ:</p>
                <div className="booked-tags">
                  {bookedDates.map((d, idx) => (
                    <span key={`${d.check_in}-${idx}`} className="booked-tag">
                      {formatDate(d.check_in)} → {formatDate(d.check_out)}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {bookingResult ? (
              <div>
                <div className="form-success" style={{ marginTop: 14 }}>
                  Đã tạo đơn đặt phòng thành công!
                </div>
                <PaymentPanel booking={bookingResult} onUpdated={setBookingResult} />
                <div className="item-actions" style={{ marginTop: 12 }}>
                  <Link to="/profile" className="btn btn-line btn-block">
                    Quản lý đơn tại trang cá nhân
                  </Link>
                </div>
              </div>
            ) : (
              <form className="book-form" onSubmit={onSubmit}>
                <label className="field">
                  <span>Nhận phòng (từ 14:00)</span>
                  <input
                    type="date"
                    min={today}
                    value={checkIn}
                    onChange={(event) => {
                      const val = event.target.value
                      setCheckIn(val)
                      if (checkOut && val && checkOut <= val) setCheckOut('')
                    }}
                  />
                </label>
                <label className="field">
                  <span>Trả phòng (trước 12:00)</span>
                  <input
                    type="date"
                    min={checkIn || today}
                    value={checkOut}
                    onChange={(event) => setCheckOut(event.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Số khách</span>
                  <input
                    type="number"
                    min="1"
                    max={totalCapacity}
                    value={guests}
                    onChange={(event) => setGuests(Number(event.target.value))}
                  />
                </label>

                {siblingRooms.length > 0 && (
                  <div className="field">
                    <span>Đặt thêm phòng cùng homestay (tùy chọn)</span>
                    <div className="svc-list">
                      {siblingRooms.map((r) => {
                        const checked = extraRoomIds.includes(r.id)
                        return (
                          <label key={r.id} className={checked ? 'svc-item svc-check is-on' : 'svc-item svc-check'}>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleExtraRoom(r.id)}
                            />
                            <span className="svc-meta">
                              <strong>Phòng {r.name}</strong>
                              <small>
                                {formatPrice(r.price)}/đêm · {r.capacity} khách
                              </small>
                            </span>
                          </label>
                        )
                      })}
                    </div>
                  </div>
                )}

                <div className="field">
                  <span>Phương thức thanh toán</span>
                  <div className="method-grid" role="radiogroup" aria-label="Phương thức thanh toán">
                    {BOOKING_METHODS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className={paymentMethod === m.id ? 'method-card is-on' : 'method-card'}
                        onClick={() => setPaymentMethod(m.id)}
                      >
                        <strong>{m.title}</strong>
                        <small>{m.desc}</small>
                      </button>
                    ))}
                  </div>
                </div>

                {servicesList.length > 0 && (
                  <div className="field">
                    <span>Dịch vụ thêm (tùy chọn)</span>
                    <div className="svc-list">
                      {servicesList.map((svc) => {
                        const checked = Number(selectedServices[svc.service_id] || 0) > 0
                        return (
                          <label key={svc.service_id} className={checked ? 'svc-item svc-check is-on' : 'svc-item svc-check'}>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleService(svc.service_id)}
                            />
                            <span className="svc-meta">
                              <strong>{svc.name}</strong>
                              <small>
                                {formatPrice(svc.price)} / {svc.unit}
                              </small>
                            </span>
                          </label>
                        )
                      })}
                    </div>
                  </div>
                )}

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
                      : 'Phòng đã chọn không còn trống trong khoảng thời gian này.'}
                  </p>
                )}

                {nights > 0 && (
                  <div className="price-breakdown">
                    <div className="price-row">
                      <span>
                        {formatPrice(nightlyTotal)} × {nights} đêm
                        {selectedRooms.length > 1 ? ` (${selectedRooms.length} phòng)` : ''}
                      </span>
                      <span>{formatPrice(baseTotal)}</span>
                    </div>
                    {discountAmount > 0 && (
                      <div className="price-row">
                        <span>Mã {appliedPromo.code} (-{discountRate}%)</span>
                        <span>-{formatPrice(discountAmount)}</span>
                      </div>
                    )}
                    {servicesTotal > 0 && (
                      <div className="price-row">
                        <span>Dịch vụ ({pickedServices.length} loại)</span>
                        <span>+{formatPrice(servicesTotal)}</span>
                      </div>
                    )}
                    <div className="price-row price-total">
                      <span>Tổng thanh toán</span>
                      <span>{formatPrice(total)}</span>
                    </div>
                  </div>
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
                      ? 'Xác nhận đặt phòng'
                      : 'Đăng nhập để đặt phòng'}
                </button>
              </form>
            )}
          </aside>
        </div>
      </div>

      {lightboxOpen && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Xem ảnh phòng ${room.name}`}
          onClick={() => setLightboxOpen(false)}
        >
          <div className="lightbox-inner" onClick={(e) => e.stopPropagation()}>
            <img src={room.images[photo]} alt={`Hình ${photo + 1} của phòng ${room.name}`} />
            <div className="lightbox-bar">
              {room.images.length > 1 && (
                <button
                  type="button"
                  className="lightbox-btn"
                  onClick={() =>
                    setPhoto((curr) => (curr - 1 + room.images.length) % room.images.length)
                  }
                >
                  ‹ Trước
                </button>
              )}
              <span>
                {photo + 1} / {room.images.length}
              </span>
              {room.images.length > 1 && (
                <button
                  type="button"
                  className="lightbox-btn"
                  onClick={() => setPhoto((curr) => (curr + 1) % room.images.length)}
                >
                  Sau ›
                </button>
              )}
              <button type="button" className="lightbox-btn" onClick={() => setLightboxOpen(false)}>
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

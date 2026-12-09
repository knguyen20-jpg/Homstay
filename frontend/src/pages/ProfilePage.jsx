import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { userApi } from '../api/adminApi.js'
import { bookingApi } from '../api/bookingApi.js'
import { reviewApi } from '../api/reviewApi.js'
import { roomApi } from '../api/roomApi.js'
import { serviceApi } from '../api/serviceApi.js'
import PaymentPanel from '../components/PaymentPanel.jsx'
import ReviewComposer from '../components/ReviewComposer.jsx'
import RoomCard from '../components/RoomCard.jsx'
import { useAuth } from '../context/useAuth.js'
import { useFavorites } from '../utils/favorites.js'
import {
  bookingStatusLabel,
  formatDate,
  formatPrice,
  nightsBetween,
  paymentMethodLabel,
  paymentStatusLabel,
  todayIsoDate,
} from '../utils/format.js'
import { mapRoomFromApi } from '../utils/mappers.js'
import './DashboardPage.css'

export default function ProfilePage() {
  const { user, loading: authLoading, refreshUser } = useAuth()
  const isStaffOrAdmin = user?.role === 'admin' || user?.role === 'staff'
  const [selectedTab, setTab] = useState(null)
  const [bookingFilter, setBookingFilter] = useState('all')

  const [profileDraft, setProfileDraft] = useState(null)
  const [profileMsg, setProfileMsg] = useState('')
  const [profileErr, setProfileErr] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [pwMsg, setPwMsg] = useState('')
  const [pwErr, setPwErr] = useState('')
  const [savingPw, setSavingPw] = useState(false)

  const [bookingsState, setBookingsState] = useState({ loadedFor: null, items: [], error: '' })
  const [servicesCatalog, setServicesCatalog] = useState([])
  const [expandedServiceBookingId, setExpandedServiceBookingId] = useState(null)
  const [serviceDraft, setServiceDraft] = useState({})
  const [addingService, setAddingService] = useState(false)
  const [actionMsg, setActionMsg] = useState('')
  const [reviewingBookingId, setReviewingBookingId] = useState(null)
  const [editingReviewId, setEditingReviewId] = useState(null)
  const [expandedPaymentId, setExpandedPaymentId] = useState(null)

  const { favoriteIds } = useFavorites()
  const favKey = !isStaffOrAdmin && favoriteIds.length > 0 ? favoriteIds.join(',') : ''
  const [savedRoomsState, setSavedRoomsState] = useState({ key: '', items: [] })

  useEffect(() => {
    document.title = 'Tài khoản — Homestay Nhà Bống'
  }, [])

  const reloadBookings = useCallback(async () => {
    if (!user || isStaffOrAdmin) return
    try {
      const res = await bookingApi.myBookings()
      setBookingsState({ loadedFor: user.user_id, items: res.data || [], error: '' })
    } catch (err) {
      setBookingsState((prev) => ({
        loadedFor: user.user_id,
        items: prev.items,
        error: err.message || 'Không thể tải danh sách đơn đặt phòng.',
      }))
    }
  }, [user, isStaffOrAdmin])

  useEffect(() => {
    if (!user || isStaffOrAdmin) return undefined
    let active = true
    Promise.all([
      bookingApi.myBookings(),
      serviceApi.list().catch(() => ({ data: [] })),
    ])
      .then(([res, svcRes]) => {
        if (!active) return
        setBookingsState({ loadedFor: user.user_id, items: res.data || [], error: '' })
        setServicesCatalog(svcRes.data || [])
      })
      .catch((err) => {
        if (active) {
          setBookingsState({
            loadedFor: user.user_id,
            items: [],
            error: err.message || 'Không thể tải danh sách đơn đặt phòng.',
          })
        }
      })
    return () => {
      active = false
    }
  }, [user, isStaffOrAdmin])

  useEffect(() => {
    if (!favKey) return undefined
    let active = true
    roomApi
      .list({ roomIds: favKey })
      .then((res) => {
        if (!active) return
        setSavedRoomsState({
          key: favKey,
          items: (res.data || []).map(mapRoomFromApi),
        })
      })
      .catch(() => {
        if (active) setSavedRoomsState({ key: favKey, items: [] })
      })
    return () => {
      active = false
    }
  }, [favKey])

  const today = todayIsoDate()
  const fullName = profileDraft?.fullName ?? user?.full_name ?? ''
  const phone = profileDraft?.phone ?? user?.phone ?? ''
  const bookings = bookingsState.items
  const showBookingsTab = !isStaffOrAdmin
  const tab = selectedTab ?? (showBookingsTab ? 'bookings' : 'account')
  const bookingsLoading = Boolean(user) && bookingsState.loadedFor !== user.user_id
  const bookingsErr = bookingsState.error
  const savedRooms = !favKey
    ? []
    : savedRoomsState.key === favKey
      ? savedRoomsState.items.filter((r) => favoriteIds.includes(r.id))
      : []
  const savedLoading = Boolean(favKey) && savedRoomsState.key !== favKey

  const pendingReviewCount = bookings.filter((b) => b.status === 'completed' && !b.review).length
  const filteredBookings =
    bookingFilter === 'all'
      ? bookings
      : bookingFilter === 'to_review'
        ? bookings.filter((b) => b.status === 'completed' && !b.review)
        : bookings.filter((b) => b.status === bookingFilter)

  if (authLoading) {
    return (
      <section className="container dash">
        <p>Đang tải thông tin tài khoản...</p>
      </section>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: '/profile' }} />
  }

  async function handleSaveProfile(event) {
    event.preventDefault()
    setProfileMsg('')
    setProfileErr('')
    setSavingProfile(true)
    try {
      await userApi.updateProfile({ fullName, phone })
      await refreshUser()
      setProfileDraft(null)
      setProfileMsg('Đã cập nhật thông tin cá nhân.')
    } catch (err) {
      setProfileErr(err.message || 'Cập nhật thất bại.')
    } finally {
      setSavingProfile(false)
    }
  }

  async function handleChangePassword(event) {
    event.preventDefault()
    setPwMsg('')
    setPwErr('')
    setSavingPw(true)
    try {
      await userApi.changePassword({ currentPassword, newPassword })
      setCurrentPassword('')
      setNewPassword('')
      setPwMsg('Đổi mật khẩu thành công.')
    } catch (err) {
      setPwErr(err.message || 'Đổi mật khẩu thất bại.')
    } finally {
      setSavingPw(false)
    }
  }

  async function handleCancelBooking(bookingId) {
    if (!window.confirm(`Bạn chắc chắn muốn hủy đơn đặt phòng #${bookingId}?`)) return
    setActionMsg('')
    try {
      await bookingApi.cancel(bookingId)
      setActionMsg(`Đã hủy đơn đặt phòng #${bookingId}.`)
      reloadBookings()
    } catch (err) {
      setBookingsState((prev) => ({ ...prev, error: err.message || 'Không thể hủy đơn.' }))
    }
  }

  async function handleCreateReview(bookingId, { rating, comment }) {
    setActionMsg('')
    await reviewApi.create({ bookingId, rating, comment })
    setReviewingBookingId(null)
    setActionMsg(`Cảm ơn bạn đã gửi đánh giá cho đơn #${bookingId}.`)
    await reloadBookings()
  }

  async function handleUpdateReview(reviewId, bookingId, { rating, comment }) {
    setActionMsg('')
    await reviewApi.update(reviewId, { rating, comment })
    setEditingReviewId(null)
    setActionMsg(`Đã cập nhật đánh giá cho đơn #${bookingId}.`)
    await reloadBookings()
  }

  async function handleDeleteMyReview(reviewId, bookingId) {
    if (!window.confirm(`Xóa đánh giá của bạn cho đơn #${bookingId}?`)) return
    setActionMsg('')
    try {
      await reviewApi.remove(reviewId)
      if (editingReviewId === reviewId) setEditingReviewId(null)
      setActionMsg(`Đã xóa đánh giá của đơn #${bookingId}.`)
      reloadBookings()
    } catch (err) {
      setBookingsState((prev) => ({ ...prev, error: err.message || 'Không thể xóa đánh giá.' }))
    }
  }

  function toggleDraftService(serviceId) {
    setServiceDraft((prev) => {
      if (prev[serviceId]) {
        const next = { ...prev }
        delete next[serviceId]
        return next
      }
      return { ...prev, [serviceId]: 1 }
    })
  }

  async function handleAddExtraServices(bookingId) {
    const items = Object.entries(serviceDraft)
      .filter(([, qty]) => Number(qty) > 0)
      .map(([serviceId, qty]) => ({ serviceId: Number(serviceId), quantity: Number(qty) }))
    if (items.length === 0) {
      setBookingsState((prev) => ({ ...prev, error: 'Vui lòng chọn ít nhất một dịch vụ để thêm.' }))
      return
    }
    setActionMsg('')
    setBookingsState((prev) => ({ ...prev, error: '' }))
    setAddingService(true)
    try {
      await bookingApi.addServices(bookingId, items)
      setExpandedServiceBookingId(null)
      setServiceDraft({})
      setActionMsg(`Đã thêm dịch vụ cho đơn #${bookingId}.`)
      await reloadBookings()
    } catch (err) {
      setBookingsState((prev) => ({ ...prev, error: err.message || 'Không thể thêm dịch vụ.' }))
    } finally {
      setAddingService(false)
    }
  }

  return (
    <section className="container dash">
      <div className="dash-head">
        <div>
          <p className="eyebrow">Tài khoản · {user.role}</p>
          <h1>Xin chào, {user.full_name}</h1>
        </div>
        <Link to={isStaffOrAdmin ? '/admin' : '/rooms'} className="btn btn-dark">
          {isStaffOrAdmin ? 'Bảng điều khiển' : 'Tìm phòng mới'}
        </Link>
      </div>

      <div className="dash-tabs">
        {showBookingsTab && (
          <button
            type="button"
            className={tab === 'bookings' ? 'chip is-on' : 'chip'}
            onClick={() => setTab('bookings')}
          >
            Đơn đặt phòng ({bookings.length})
          </button>
        )}
        {!isStaffOrAdmin && (
          <button
            type="button"
            className={tab === 'saved' ? 'chip is-on' : 'chip'}
            onClick={() => setTab('saved')}
          >
            Phòng đã lưu ({favoriteIds.length})
          </button>
        )}
        <button
          type="button"
          className={tab === 'account' ? 'chip is-on' : 'chip'}
          onClick={() => setTab('account')}
        >
          Hồ sơ & Mật khẩu
        </button>
      </div>

      {tab === 'bookings' && !isStaffOrAdmin ? (
        <div className="item-list">
          {bookings.length > 0 && (
            <div className="filter-row">
              {[
                { id: 'all', label: `Tất cả (${bookings.length})` },
                ...(pendingReviewCount > 0
                  ? [{ id: 'to_review', label: `Chờ đánh giá (${pendingReviewCount})` }]
                  : []),
                { id: 'pending', label: 'Chờ xác nhận' },
                { id: 'confirmed', label: 'Đã xác nhận' },
                { id: 'checked_in', label: 'Đang ở' },
                { id: 'completed', label: 'Hoàn thành' },
                { id: 'cancelled', label: 'Đã hủy' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={bookingFilter === f.id ? 'chip is-on' : 'chip'}
                  onClick={() => setBookingFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}

          {actionMsg && <div className="form-success">{actionMsg}</div>}
          {bookingsErr && <p className="form-error">{bookingsErr}</p>}
          {bookingsLoading ? (
            <p className="form-note">Đang tải đơn đặt phòng...</p>
          ) : bookings.length === 0 ? (
            <div className="dash-card">
              <p className="form-note">Bạn chưa có đơn đặt phòng nào.</p>
            </div>
          ) : filteredBookings.length === 0 ? (
            <div className="dash-card">
              <p className="form-note">Không có đơn nào ở trạng thái này.</p>
            </div>
          ) : (
            filteredBookings.map((booking) => {
              const checkInIso = String(booking.check_in).slice(0, 10)
              const daysUntilCheckIn =
                ['pending', 'confirmed'].includes(booking.status)
                  ? checkInIso === today
                    ? 0
                    : nightsBetween(today, checkInIso)
                  : null
              const primaryRoomId = booking.rooms?.[0]?.room_id

              return (
                <article key={booking.booking_id} className="item-card">
                  <div className="item-top">
                    <div>
                      <strong>
                        Đơn #{booking.booking_id} · {booking.homestay_name} ({booking.homestay_city})
                      </strong>
                      <p className="form-note">
                        {formatDate(booking.check_in)} → {formatDate(booking.check_out)}
                        {daysUntilCheckIn === 0 && ' · Hôm nay nhận phòng (14:00)'}
                        {daysUntilCheckIn > 0 && ` · Còn ${daysUntilCheckIn} ngày nữa nhận phòng`}
                      </p>
                    </div>
                    <span className="badge">{bookingStatusLabel(booking.status)}</span>
                  </div>

                  <p>
                    Phòng:{' '}
                    {(booking.rooms || []).map((r) => `${r.room_name} (${r.room_type})`).join(', ')}
                  </p>
                  {(booking.services || []).length > 0 && (
                    <p className="form-note">
                      Dịch vụ:{' '}
                      {booking.services
                        .map((s) => (s.quantity > 1 ? `${s.name} (×${s.quantity})` : s.name))
                        .join(', ')}
                    </p>
                  )}
                  <p>
                    Tổng tiền: <strong>{formatPrice(booking.total_price)}</strong>
                    {booking.promotion_code ? ` · Mã ${booking.promotion_code}` : ''}
                  </p>
                  {booking.payment && (
                    <p className="form-note">
                      Thanh toán: {paymentMethodLabel(booking.payment.method)} ·{' '}
                      {paymentStatusLabel(booking.payment.status)}
                    </p>
                  )}

                  <div className="item-actions">
                    {booking.status !== 'cancelled' && (
                      <button
                        type="button"
                        className="btn btn-dark btn-sm"
                        onClick={() =>
                          setExpandedPaymentId((curr) =>
                            curr === booking.booking_id ? null : booking.booking_id,
                          )
                        }
                      >
                        {expandedPaymentId === booking.booking_id
                          ? 'Ẩn phiếu thanh toán'
                          : booking.payment?.status === 'completed'
                            ? 'Xem phiếu đặt phòng'
                            : 'Thanh toán / Đổi phương thức'}
                      </button>
                    )}
                    {['pending', 'confirmed', 'checked_in'].includes(booking.status) && servicesCatalog.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        onClick={() => {
                          setServiceDraft({})
                          setExpandedServiceBookingId((curr) =>
                            curr === booking.booking_id ? null : booking.booking_id,
                          )
                        }}
                      >
                        {expandedServiceBookingId === booking.booking_id ? 'Đóng dịch vụ' : 'Thêm dịch vụ'}
                      </button>
                    )}
                    {['pending', 'confirmed'].includes(booking.status) && (
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        onClick={() => handleCancelBooking(booking.booking_id)}
                      >
                        Hủy đơn
                      </button>
                    )}
                    {['completed', 'cancelled'].includes(booking.status) && primaryRoomId && (
                      <Link to={`/rooms/${primaryRoomId}`} className="btn btn-line btn-sm">
                        Đặt lại
                      </Link>
                    )}
                    {booking.status === 'completed' && !booking.review && (
                      <button
                        type="button"
                        className="btn btn-dark btn-sm"
                        onClick={() =>
                          setReviewingBookingId((curr) =>
                            curr === booking.booking_id ? null : booking.booking_id,
                          )
                        }
                      >
                        {reviewingBookingId === booking.booking_id ? 'Đóng đánh giá' : '★ Viết đánh giá'}
                      </button>
                    )}
                  </div>

                  {expandedServiceBookingId === booking.booking_id && (
                    <div className="svc-picker-box">
                      <strong>Chọn dịch vụ muốn đặt thêm cho đơn #{booking.booking_id}</strong>
                      <div className="svc-picker-grid">
                        {servicesCatalog.map((svc) => {
                          const checked = Number(serviceDraft[svc.service_id] || 0) > 0
                          return (
                            <label key={svc.service_id} className={checked ? 'svc-picker-item svc-picker-label is-on' : 'svc-picker-item svc-picker-label'}>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleDraftService(svc.service_id)}
                              />
                              <span className="svc-picker-info">
                                <strong>{svc.name}</strong>
                                <small>{formatPrice(svc.price)} / {svc.unit}</small>
                              </span>
                            </label>
                          )
                        })}
                      </div>
                      <div className="item-actions">
                        <button
                          type="button"
                          className="btn btn-dark btn-sm"
                          disabled={addingService}
                          onClick={() => handleAddExtraServices(booking.booking_id)}
                        >
                          {addingService ? 'Đang thêm...' : 'Xác nhận thêm dịch vụ'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-line btn-sm"
                          onClick={() => {
                            setExpandedServiceBookingId(null)
                            setServiceDraft({})
                          }}
                        >
                          Đóng
                        </button>
                      </div>
                    </div>
                  )}

                  {expandedPaymentId === booking.booking_id && (
                    <PaymentPanel booking={booking} onUpdated={() => reloadBookings()} />
                  )}

                  {booking.review ? (
                    editingReviewId === booking.review.review_id ? (
                      <ReviewComposer
                        title={`Chỉnh sửa đánh giá đơn #${booking.booking_id}`}
                        initialRating={booking.review.rating}
                        initialComment={booking.review.comment || ''}
                        submitLabel="Lưu đánh giá"
                        onSubmit={(data) => handleUpdateReview(booking.review.review_id, booking.booking_id, data)}
                        onCancel={() => setEditingReviewId(null)}
                      />
                    ) : (
                      <div className="form-success" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                        <span>
                          Đánh giá của bạn: {booking.review.rating}/5 ★ — {booking.review.comment || 'Không có nhận xét'}
                        </span>
                        <div className="item-actions">
                          <button
                            type="button"
                            className="btn btn-line btn-sm"
                            onClick={() => setEditingReviewId(booking.review.review_id)}
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            className="btn btn-line btn-sm"
                            onClick={() => handleDeleteMyReview(booking.review.review_id, booking.booking_id)}
                          >
                            Xóa
                          </button>
                        </div>
                      </div>
                    )
                  ) : (
                    booking.status === 'completed' &&
                    reviewingBookingId === booking.booking_id && (
                      <ReviewComposer
                        title={`Đánh giá trải nghiệm đơn #${booking.booking_id}`}
                        onSubmit={(data) => handleCreateReview(booking.booking_id, data)}
                        onCancel={() => setReviewingBookingId(null)}
                      />
                    )
                  )}
                </article>
              )
            })
          )}
        </div>
      ) : tab === 'saved' && !isStaffOrAdmin ? (
        savedLoading ? (
          <p className="form-note">Đang tải danh sách phòng đã lưu...</p>
        ) : savedRooms.length === 0 ? (
          <div className="dash-card">
            <p className="form-note">Bạn chưa lưu phòng nào. Nhấn biểu tượng ♡ trên phòng bạn thích để lưu lại.</p>
          </div>
        ) : (
          <div className="saved-room-grid">
            {savedRooms.map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>
        )
      ) : (
        <div className="dash-grid">
          <div className="dash-card">
            <h2>Thông tin cá nhân</h2>
            <form className="dash-form" onSubmit={handleSaveProfile}>
              <label className="field">
                <span>Email</span>
                <input type="email" value={user.email} disabled />
              </label>
              <label className="field">
                <span>Họ và tên</span>
                <input
                  value={fullName}
                  onChange={(e) => setProfileDraft({ fullName: e.target.value, phone })}
                  required
                />
              </label>
              <label className="field">
                <span>Số điện thoại</span>
                <input
                  value={phone}
                  onChange={(e) => setProfileDraft({ fullName, phone: e.target.value })}
                />
              </label>
              {profileErr && <p className="form-error">{profileErr}</p>}
              {profileMsg && <div className="form-success">{profileMsg}</div>}
              <button type="submit" className="btn btn-dark" disabled={savingProfile}>
                {savingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </form>
          </div>

          <div className="dash-card">
            <h2>Đổi mật khẩu</h2>
            <form className="dash-form" onSubmit={handleChangePassword}>
              <label className="field">
                <span>Mật khẩu hiện tại</span>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Mật khẩu mới</span>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </label>
              {pwErr && <p className="form-error">{pwErr}</p>}
              {pwMsg && <div className="form-success">{pwMsg}</div>}
              <button type="submit" className="btn btn-dark" disabled={savingPw}>
                {savingPw ? 'Đang cập nhật...' : 'Đổi mật khẩu'}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  )
}

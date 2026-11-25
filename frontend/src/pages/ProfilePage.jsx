import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { userApi } from '../api/adminApi.js'
import { bookingApi } from '../api/bookingApi.js'
import { reviewApi } from '../api/reviewApi.js'
import { useAuth } from '../context/AuthContext.jsx'
import {
  bookingStatusLabel,
  formatDate,
  formatPrice,
  paymentMethodLabel,
  paymentStatusLabel,
} from '../utils/format.js'
import './DashboardPage.css'

export default function ProfilePage() {
  const { user, loading: authLoading, refreshUser } = useAuth()
  const [tab, setTab] = useState('bookings')

  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [profileMsg, setProfileMsg] = useState('')
  const [profileErr, setProfileErr] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [pwMsg, setPwMsg] = useState('')
  const [pwErr, setPwErr] = useState('')
  const [savingPw, setSavingPw] = useState(false)

  const [bookings, setBookings] = useState([])
  const [bookingsLoading, setBookingsLoading] = useState(true)
  const [bookingsErr, setBookingsErr] = useState('')
  const [actionMsg, setActionMsg] = useState('')

  const [reviewDrafts, setReviewDrafts] = useState({})

  useEffect(() => {
    document.title = 'Tài khoản — Mộc Stay'
  }, [])

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '')
      setPhone(user.phone || '')
    }
  }, [user])

  const loadBookings = useCallback(async () => {
    if (!user) return
    setBookingsLoading(true)
    setBookingsErr('')
    try {
      const res = await bookingApi.myBookings()
      setBookings(res.data || [])
    } catch (err) {
      setBookingsErr(err.message || 'Không thể tải danh sách đơn đặt phòng.')
    } finally {
      setBookingsLoading(false)
    }
  }, [user])

  useEffect(() => {
    loadBookings()
  }, [loadBookings])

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
    setActionMsg('')
    setBookingsErr('')
    try {
      await bookingApi.cancel(bookingId)
      setActionMsg(`Đã hủy đơn đặt phòng #${bookingId}.`)
      loadBookings()
    } catch (err) {
      setBookingsErr(err.message || 'Không thể hủy đơn.')
    }
  }

  async function handleSubmitReview(bookingId) {
    const draft = reviewDrafts[bookingId] || { rating: 5, comment: '' }
    setBookingsErr('')
    setActionMsg('')
    try {
      await reviewApi.create({
        bookingId,
        rating: Number(draft.rating || 5),
        comment: draft.comment || '',
      })
      setActionMsg(`Cảm ơn bạn đã gửi đánh giá cho đơn #${bookingId}.`)
      loadBookings()
    } catch (err) {
      setBookingsErr(err.message || 'Không thể gửi đánh giá.')
    }
  }

  return (
    <section className="container dash">
      <div className="dash-head">
        <div>
          <p className="eyebrow">Tài khoản · {user.role}</p>
          <h1>Xin chào, {user.full_name}</h1>
        </div>
        <Link to="/rooms" className="btn btn-dark">
          Tìm phòng mới
        </Link>
      </div>

      <div className="dash-tabs">
        <button
          type="button"
          className={tab === 'bookings' ? 'chip is-on' : 'chip'}
          onClick={() => setTab('bookings')}
        >
          Đơn đặt phòng ({bookings.length})
        </button>
        <button
          type="button"
          className={tab === 'account' ? 'chip is-on' : 'chip'}
          onClick={() => setTab('account')}
        >
          Hồ sơ & Mật khẩu
        </button>
      </div>

      {tab === 'bookings' ? (
        <div className="item-list">
          {actionMsg && <div className="form-success">{actionMsg}</div>}
          {bookingsErr && <p className="form-error">{bookingsErr}</p>}
          {bookingsLoading ? (
            <p className="form-note">Đang tải đơn đặt phòng...</p>
          ) : bookings.length === 0 ? (
            <div className="dash-card">
              <p className="form-note">Bạn chưa có đơn đặt phòng nào.</p>
            </div>
          ) : (
            bookings.map((booking) => {
              const draft = reviewDrafts[booking.booking_id] || { rating: 5, comment: '' }
              return (
                <article key={booking.booking_id} className="item-card">
                  <div className="item-top">
                    <div>
                      <strong>
                        Đơn #{booking.booking_id} · {booking.homestay_name} ({booking.homestay_city})
                      </strong>
                      <p className="form-note">
                        {formatDate(booking.check_in)} → {formatDate(booking.check_out)}
                      </p>
                    </div>
                    <span className="badge">{bookingStatusLabel(booking.status)}</span>
                  </div>

                  <p>
                    Phòng:{' '}
                    {(booking.rooms || []).map((r) => `${r.room_name} (${r.room_type})`).join(', ')}
                  </p>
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

                  {['pending', 'confirmed'].includes(booking.status) && (
                    <div className="item-actions">
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        onClick={() => handleCancelBooking(booking.booking_id)}
                      >
                        Hủy đơn
                      </button>
                    </div>
                  )}

                  {booking.review ? (
                    <div className="form-success">
                      Đánh giá của bạn: {booking.review.rating}/5 ★ — {booking.review.comment || 'Không có nhận xét'}
                    </div>
                  ) : (
                    booking.status === 'completed' && (
                      <div className="dash-form" style={{ marginTop: 8 }}>
                        <div className="dash-form-row">
                          <label className="field">
                            <span>Chấm điểm</span>
                            <select
                              value={draft.rating}
                              onChange={(e) =>
                                setReviewDrafts((prev) => ({
                                  ...prev,
                                  [booking.booking_id]: { ...draft, rating: e.target.value },
                                }))
                              }
                            >
                              <option value="5">5 sao</option>
                              <option value="4">4 sao</option>
                              <option value="3">3 sao</option>
                              <option value="2">2 sao</option>
                              <option value="1">1 sao</option>
                            </select>
                          </label>
                          <label className="field">
                            <span>Nhận xét</span>
                            <input
                              type="text"
                              placeholder="Chia sẻ trải nghiệm của bạn..."
                              value={draft.comment}
                              onChange={(e) =>
                                setReviewDrafts((prev) => ({
                                  ...prev,
                                  [booking.booking_id]: { ...draft, comment: e.target.value },
                                }))
                              }
                            />
                          </label>
                        </div>
                        <div className="item-actions">
                          <button
                            type="button"
                            className="btn btn-dark btn-sm"
                            onClick={() => handleSubmitReview(booking.booking_id)}
                          >
                            Gửi đánh giá
                          </button>
                        </div>
                      </div>
                    )
                  )}
                </article>
              )
            })
          )}
        </div>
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
                <input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              </label>
              <label className="field">
                <span>Số điện thoại</span>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} />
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

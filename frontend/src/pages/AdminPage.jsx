import { useCallback, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { adminApi, userApi } from '../api/adminApi.js'
import { bookingApi } from '../api/bookingApi.js'
import { homestayApi } from '../api/homestayApi.js'
import { promotionApi } from '../api/promotionApi.js'
import { roomApi } from '../api/roomApi.js'
import { useAuth } from '../context/AuthContext.jsx'
import {
  bookingStatusLabel,
  formatDate,
  formatPrice,
  paymentMethodLabel,
  paymentStatusLabel,
  statusLabel,
} from '../utils/format.js'
import './DashboardPage.css'

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth()
  const isAdmin = user?.role === 'admin'
  const isStaffOrAdmin = user?.role === 'admin' || user?.role === 'staff'

  const [tab, setTab] = useState('bookings')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [dashboard, setDashboard] = useState(null)
  const [bookings, setBookings] = useState([])
  const [homestays, setHomestays] = useState([])
  const [rooms, setRooms] = useState([])
  const [roomTypes, setRoomTypes] = useState([])
  const [users, setUsers] = useState([])
  const [promotions, setPromotions] = useState([])

  const [stayForm, setStayForm] = useState({ name: '', address: '', city: '', district: '', description: '' })
  const [roomForm, setRoomForm] = useState({ homestayId: '', roomTypeId: '', roomName: '', price: '', capacity: 2 })
  const [promoForm, setPromoForm] = useState({ code: '', discount: 10, startDate: '', endDate: '' })

  useEffect(() => {
    document.title = 'Quản trị — Mộc Stay'
  }, [])

  useEffect(() => {
    if (isAdmin) setTab('overview')
  }, [isAdmin])

  const loadData = useCallback(async () => {
    if (!isStaffOrAdmin) return
    setLoading(true)
    setError('')
    try {
      const [bookRes, stayRes, roomRes, typeRes] = await Promise.all([
        bookingApi.listAll(),
        homestayApi.list({ includeInactive: 'true' }),
        roomApi.list({ includeInactive: 'true' }),
        roomApi.types(),
      ])
      setBookings(bookRes.data || [])
      setHomestays(stayRes.data || [])
      setRooms(roomRes.data || [])
      setRoomTypes(typeRes.data || [])

      if (isAdmin) {
        const [dashRes, userRes, promoRes] = await Promise.all([
          adminApi.dashboard(),
          userApi.listUsers(),
          promotionApi.list(),
        ])
        setDashboard(dashRes.data)
        setUsers(userRes.data || [])
        setPromotions(promoRes.data || [])
      }
    } catch (err) {
      setError(err.message || 'Không thể tải dữ liệu quản trị.')
    } finally {
      setLoading(false)
    }
  }, [isAdmin, isStaffOrAdmin])

  useEffect(() => {
    loadData()
  }, [loadData])

  if (authLoading) {
    return (
      <section className="container dash">
        <p>Đang kiểm tra quyền truy cập...</p>
      </section>
    )
  }

  if (!user) return <Navigate to="/login" replace state={{ from: '/admin' }} />
  if (!isStaffOrAdmin) return <Navigate to="/profile" replace />

  async function handleBookingStatus(bookingId, status) {
    setError('')
    setNotice('')
    try {
      await bookingApi.updateStatus(bookingId, status)
      setNotice(`Đã cập nhật trạng thái đơn #${bookingId}.`)
      loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleConfirmPayment(bookingId) {
    setError('')
    setNotice('')
    try {
      await bookingApi.updatePayment(bookingId, { status: 'completed' })
      setNotice(`Đã xác nhận thanh toán cho đơn #${bookingId}.`)
      loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleCreateHomestay(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    try {
      await homestayApi.create(stayForm)
      setStayForm({ name: '', address: '', city: '', district: '', description: '' })
      setNotice('Đã thêm homestay mới.')
      loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleToggleHomestayStatus(stay) {
    setError('')
    setNotice('')
    try {
      const nextStatus = stay.status === 'active' ? 'inactive' : 'active'
      await homestayApi.update(stay.homestay_id, { status: nextStatus })
      setNotice(`Đã chuyển ${stay.name} sang trạng thái ${nextStatus}.`)
      loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleCreateRoom(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    try {
      await roomApi.create({
        homestayId: Number(roomForm.homestayId),
        roomTypeId: Number(roomForm.roomTypeId),
        roomName: roomForm.roomName,
        price: Number(roomForm.price),
        capacity: Number(roomForm.capacity),
      })
      setRoomForm({ homestayId: '', roomTypeId: '', roomName: '', price: '', capacity: 2 })
      setNotice('Đã thêm phòng mới.')
      loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleRoomStatusChange(roomId, status) {
    setError('')
    setNotice('')
    try {
      await roomApi.update(roomId, { status })
      setNotice('Đã cập nhật trạng thái phòng.')
      loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleUserUpdate(targetId, payload) {
    setError('')
    setNotice('')
    try {
      await userApi.updateUserByAdmin(targetId, payload)
      setNotice('Đã cập nhật tài khoản người dùng.')
      loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleCreatePromo(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    try {
      await promotionApi.create({
        ...promoForm,
        discount: Number(promoForm.discount),
      })
      setPromoForm({ code: '', discount: 10, startDate: '', endDate: '' })
      setNotice('Đã tạo mã khuyến mãi.')
      loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleDeletePromo(id) {
    setError('')
    setNotice('')
    try {
      await promotionApi.remove(id)
      setNotice('Đã xóa mã khuyến mãi.')
      loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <section className="container dash">
      <div className="dash-head">
        <div>
          <p className="eyebrow">Quản trị · {user.role}</p>
          <h1>Bảng điều khiển Mộc Stay</h1>
        </div>
        <button type="button" className="btn btn-line" onClick={loadData} disabled={loading}>
          {loading ? 'Đang tải...' : 'Làm mới dữ liệu'}
        </button>
      </div>

      <div className="dash-tabs">
        {isAdmin && (
          <button type="button" className={tab === 'overview' ? 'chip is-on' : 'chip'} onClick={() => setTab('overview')}>
            Tổng quan
          </button>
        )}
        <button type="button" className={tab === 'bookings' ? 'chip is-on' : 'chip'} onClick={() => setTab('bookings')}>
          Đơn đặt phòng ({bookings.length})
        </button>
        {isAdmin && (
          <button type="button" className={tab === 'homestays' ? 'chip is-on' : 'chip'} onClick={() => setTab('homestays')}>
            Homestay ({homestays.length})
          </button>
        )}
        <button type="button" className={tab === 'rooms' ? 'chip is-on' : 'chip'} onClick={() => setTab('rooms')}>
          Phòng ({rooms.length})
        </button>
        {isAdmin && (
          <button type="button" className={tab === 'users' ? 'chip is-on' : 'chip'} onClick={() => setTab('users')}>
            Người dùng ({users.length})
          </button>
        )}
        {isAdmin && (
          <button type="button" className={tab === 'promotions' ? 'chip is-on' : 'chip'} onClick={() => setTab('promotions')}>
            Khuyến mãi ({promotions.length})
          </button>
        )}
      </div>

      {notice && <div className="form-success" style={{ marginBottom: 16 }}>{notice}</div>}
      {error && <p className="form-error" style={{ marginBottom: 16 }}>{error}</p>}

      {tab === 'overview' && isAdmin && dashboard && (
        <>
          <div className="stat-grid">
            <div className="stat-card">
              <p className="stat-label">Doanh thu đã thu</p>
              <p className="stat-value">{formatPrice(dashboard.summary.total_revenue)}</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Tổng đơn đặt</p>
              <p className="stat-value">{dashboard.summary.total_bookings}</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Đơn chờ xác nhận</p>
              <p className="stat-value">{dashboard.summary.pending_bookings}</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Homestay hoạt động</p>
              <p className="stat-value">{dashboard.summary.active_homestays}</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Tổng phòng</p>
              <p className="stat-value">{dashboard.summary.total_rooms}</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Khách hàng</p>
              <p className="stat-value">{dashboard.summary.total_customers}</p>
            </div>
          </div>

          <div className="dash-grid">
            <div className="table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Homestay</th>
                    <th>Thành phố</th>
                    <th>Doanh thu</th>
                  </tr>
                </thead>
                <tbody>
                  {(dashboard.revenuePerHomestay || []).map((row) => (
                    <tr key={row.homestay_id}>
                      <td>{row.homestay_name}</td>
                      <td>{row.city}</td>
                      <td>{formatPrice(row.total_revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Phòng</th>
                    <th>Homestay</th>
                    <th>Số đơn</th>
                    <th>Số ngày đặt</th>
                  </tr>
                </thead>
                <tbody>
                  {(dashboard.roomOccupancy || []).map((row) => (
                    <tr key={row.room_id}>
                      <td>{row.room_name}</td>
                      <td>{row.homestay_name}</td>
                      <td>{row.total_bookings}</td>
                      <td>{row.total_booked_days}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab === 'bookings' && (
        <div className="item-list">
          {bookings.map((b) => (
            <article key={b.booking_id} className="item-card">
              <div className="item-top">
                <div>
                  <strong>
                    #{b.booking_id} · {b.customer_name} ({b.customer_email})
                  </strong>
                  <p className="form-note">
                    {b.homestay_name} · {formatDate(b.check_in)} → {formatDate(b.check_out)}
                  </p>
                </div>
                <span className="badge">{bookingStatusLabel(b.status)}</span>
              </div>
              <p>
                Phòng: {(b.rooms || []).map((r) => r.room_name).join(', ')} · Tổng:{' '}
                <strong>{formatPrice(b.total_price)}</strong>
              </p>
              {b.payment && (
                <p className="form-note">
                  Thanh toán: {paymentMethodLabel(b.payment.method)} · {paymentStatusLabel(b.payment.status)}
                </p>
              )}
              <div className="item-actions">
                {b.status === 'pending' && (
                  <button type="button" className="btn btn-dark btn-sm" onClick={() => handleBookingStatus(b.booking_id, 'confirmed')}>
                    Xác nhận đơn
                  </button>
                )}
                {b.status === 'confirmed' && (
                  <button type="button" className="btn btn-dark btn-sm" onClick={() => handleBookingStatus(b.booking_id, 'checked_in')}>
                    Check-in
                  </button>
                )}
                {b.status === 'checked_in' && (
                  <button type="button" className="btn btn-dark btn-sm" onClick={() => handleBookingStatus(b.booking_id, 'completed')}>
                    Hoàn thành
                  </button>
                )}
                {['pending', 'confirmed'].includes(b.status) && (
                  <button type="button" className="btn btn-line btn-sm" onClick={() => handleBookingStatus(b.booking_id, 'cancelled')}>
                    Hủy đơn
                  </button>
                )}
                {b.payment && b.payment.status === 'pending' && (
                  <button type="button" className="btn btn-line btn-sm" onClick={() => handleConfirmPayment(b.booking_id)}>
                    Xác nhận đã thanh toán
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === 'homestays' && isAdmin && (
        <div className="dash-grid">
          <div className="dash-card">
            <h2>Thêm homestay</h2>
            <form className="dash-form" onSubmit={handleCreateHomestay}>
              <label className="field">
                <span>Tên homestay</span>
                <input value={stayForm.name} onChange={(e) => setStayForm({ ...stayForm, name: e.target.value })} required />
              </label>
              <label className="field">
                <span>Địa chỉ</span>
                <input value={stayForm.address} onChange={(e) => setStayForm({ ...stayForm, address: e.target.value })} required />
              </label>
              <div className="dash-form-row">
                <label className="field">
                  <span>Thành phố</span>
                  <input value={stayForm.city} onChange={(e) => setStayForm({ ...stayForm, city: e.target.value })} required />
                </label>
                <label className="field">
                  <span>Quận / Huyện</span>
                  <input value={stayForm.district} onChange={(e) => setStayForm({ ...stayForm, district: e.target.value })} />
                </label>
              </div>
              <label className="field">
                <span>Mô tả</span>
                <textarea value={stayForm.description} onChange={(e) => setStayForm({ ...stayForm, description: e.target.value })} />
              </label>
              <button type="submit" className="btn btn-dark">Thêm homestay</button>
            </form>
          </div>

          <div className="item-list">
            {homestays.map((stay) => (
              <article key={stay.homestay_id} className="item-card">
                <div className="item-top">
                  <strong>{stay.name}</strong>
                  <span className="badge">{stay.status}</span>
                </div>
                <p className="form-note">
                  {stay.address}, {stay.district ? `${stay.district}, ` : ''}{stay.city} · {stay.room_count} phòng
                </p>
                <div className="item-actions">
                  <button type="button" className="btn btn-line btn-sm" onClick={() => handleToggleHomestayStatus(stay)}>
                    {stay.status === 'active' ? 'Tạm ngừng' : 'Kích hoạt'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === 'rooms' && (
        <div className="dash-grid">
          <div className="dash-card">
            <h2>Thêm phòng</h2>
            <form className="dash-form" onSubmit={handleCreateRoom}>
              <label className="field">
                <span>Homestay</span>
                <select value={roomForm.homestayId} onChange={(e) => setRoomForm({ ...roomForm, homestayId: e.target.value })} required>
                  <option value="">Chọn homestay</option>
                  {homestays.map((h) => (
                    <option key={h.homestay_id} value={h.homestay_id}>{h.name}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Hạng phòng</span>
                <select value={roomForm.roomTypeId} onChange={(e) => setRoomForm({ ...roomForm, roomTypeId: e.target.value })} required>
                  <option value="">Chọn hạng phòng</option>
                  {roomTypes.map((t) => (
                    <option key={t.room_type_id} value={t.room_type_id}>{t.type_name}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Tên phòng</span>
                <input value={roomForm.roomName} onChange={(e) => setRoomForm({ ...roomForm, roomName: e.target.value })} required />
              </label>
              <div className="dash-form-row">
                <label className="field">
                  <span>Giá / đêm (VNĐ)</span>
                  <input type="number" min="1000" value={roomForm.price} onChange={(e) => setRoomForm({ ...roomForm, price: e.target.value })} required />
                </label>
                <label className="field">
                  <span>Sức chứa</span>
                  <input type="number" min="1" value={roomForm.capacity} onChange={(e) => setRoomForm({ ...roomForm, capacity: e.target.value })} required />
                </label>
              </div>
              <button type="submit" className="btn btn-dark">Thêm phòng</button>
            </form>
          </div>

          <div className="item-list">
            {rooms.map((room) => (
              <article key={room.room_id} className="item-card">
                <div className="item-top">
                  <strong>{room.room_name} · {room.homestay_name}</strong>
                  <span className="badge">{statusLabel(room.status)}</span>
                </div>
                <p className="form-note">
                  {room.room_type} · {room.capacity} khách · {formatPrice(room.price)} / đêm
                </p>
                <div className="item-actions">
                  <select
                    value={room.status}
                    onChange={(e) => handleRoomStatusChange(room.room_id, e.target.value)}
                    aria-label={`Trạng thái phòng ${room.room_name}`}
                  >
                    <option value="available">Còn phòng</option>
                    <option value="booked">Đã đặt</option>
                    <option value="occupied">Đang ở</option>
                    <option value="maintenance">Bảo trì</option>
                  </select>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === 'users' && isAdmin && (
        <div className="table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Họ tên</th>
                <th>Email</th>
                <th>Vai trò</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.user_id}>
                  <td>{u.user_id}</td>
                  <td>{u.full_name}</td>
                  <td>{u.email}</td>
                  <td>
                    <select
                      value={u.role}
                      onChange={(e) => handleUserUpdate(u.user_id, { role: e.target.value })}
                      disabled={u.user_id === user.user_id}
                    >
                      <option value="customer">customer</option>
                      <option value="staff">staff</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td>
                    <select
                      value={u.status}
                      onChange={(e) => handleUserUpdate(u.user_id, { status: e.target.value })}
                      disabled={u.user_id === user.user_id}
                    >
                      <option value="active">active</option>
                      <option value="banned">banned</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'promotions' && isAdmin && (
        <div className="dash-grid">
          <div className="dash-card">
            <h2>Tạo mã khuyến mãi</h2>
            <form className="dash-form" onSubmit={handleCreatePromo}>
              <label className="field">
                <span>Mã code</span>
                <input value={promoForm.code} onChange={(e) => setPromoForm({ ...promoForm, code: e.target.value })} required />
              </label>
              <label className="field">
                <span>Giảm giá (%)</span>
                <input type="number" min="0" max="100" value={promoForm.discount} onChange={(e) => setPromoForm({ ...promoForm, discount: e.target.value })} required />
              </label>
              <div className="dash-form-row">
                <label className="field">
                  <span>Từ ngày</span>
                  <input type="date" value={promoForm.startDate} onChange={(e) => setPromoForm({ ...promoForm, startDate: e.target.value })} required />
                </label>
                <label className="field">
                  <span>Đến ngày</span>
                  <input type="date" value={promoForm.endDate} onChange={(e) => setPromoForm({ ...promoForm, endDate: e.target.value })} required />
                </label>
              </div>
              <button type="submit" className="btn btn-dark">Tạo mã</button>
            </form>
          </div>

          <div className="item-list">
            {promotions.map((p) => (
              <article key={p.promotion_id} className="item-card">
                <div className="item-top">
                  <strong>{p.code} · Giảm {Number(p.discount)}%</strong>
                  <span className="badge">{p.is_active ? 'Đang áp dụng' : 'Hết hạn'}</span>
                </div>
                <p className="form-note">
                  {formatDate(p.start_date)} → {formatDate(p.end_date)}
                </p>
                <div className="item-actions">
                  <button type="button" className="btn btn-line btn-sm" onClick={() => handleDeletePromo(p.promotion_id)}>
                    Xóa mã
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

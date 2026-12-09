import { useCallback, useEffect, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { adminApi, userApi } from '../api/adminApi.js'
import { bookingApi } from '../api/bookingApi.js'
import { homestayApi } from '../api/homestayApi.js'
import { promotionApi } from '../api/promotionApi.js'
import { reviewApi } from '../api/reviewApi.js'
import { roomApi } from '../api/roomApi.js'
import { serviceApi } from '../api/serviceApi.js'
import PaymentPanel from '../components/PaymentPanel.jsx'
import { useAuth } from '../context/useAuth.js'
import {
  bookingStatusLabel,
  formatDate,
  formatPrice,
  paymentMethodLabel,
  paymentStatusLabel,
  statusLabel,
  todayIsoDate,
} from '../utils/format.js'
import './DashboardPage.css'

const EMPTY_STAY_FORM = { name: '', address: '', city: '', district: '', description: '', imageUrl: '' }
const EMPTY_ROOM_FORM = {
  homestayId: '',
  roomTypeId: '',
  roomName: '',
  price: '',
  capacity: 2,
  imageUrl: '',
  status: 'available',
  amenityIds: [],
}
const EMPTY_USER_FORM = { fullName: '', email: '', phone: '', password: '', role: 'staff', status: 'active' }
const EMPTY_SERVICE_FORM = { name: '', price: '', unit: 'lượt', description: '', status: 'active' }
const ADMIN_TABS = ['overview', 'bookings', 'homestays', 'rooms', 'users', 'promotions', 'services', 'staff', 'reviews']
const STAFF_TABS = ['bookings', 'rooms']

function adminRoomStatusLabel(status) {
  if (status === 'available') return 'Đang mở'
  if (status === 'occupied') return 'Đang có khách'
  if (status === 'booked') return 'Đã giữ chỗ'
  return statusLabel(status)
}

function toInputDate(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function csvCell(value) {
  const str = String(value ?? '').replace(/"/g, '""')
  return `"${str}"`
}

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth()
  const isAdmin = user?.role === 'admin'
  const isStaffOrAdmin = user?.role === 'admin' || user?.role === 'staff'

  const [searchParams, setSearchParams] = useSearchParams()
  const rawTab = searchParams.get('tab')
  const allowedTabs = isAdmin ? ADMIN_TABS : STAFF_TABS
  const tab = allowedTabs.includes(rawTab) ? rawTab : isAdmin ? 'overview' : 'bookings'

  function setTab(nextTab) {
    setSearchParams({ tab: nextTab })
  }
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [dashboard, setDashboard] = useState(null)
  const [bookings, setBookings] = useState([])
  const [homestays, setHomestays] = useState([])
  const [rooms, setRooms] = useState([])
  const [roomTypes, setRoomTypes] = useState([])
  const [amenities, setAmenities] = useState([])
  const [users, setUsers] = useState([])
  const [promotions, setPromotions] = useState([])
  const [assignments, setAssignments] = useState([])
  const [reviews, setReviews] = useState([])
  const [services, setServices] = useState([])

  const [stayForm, setStayForm] = useState(EMPTY_STAY_FORM)
  const [editingStayId, setEditingStayId] = useState(null)

  const [roomForm, setRoomForm] = useState(EMPTY_ROOM_FORM)
  const [editingRoomId, setEditingRoomId] = useState(null)

  const [promoForm, setPromoForm] = useState({ code: '', discount: 10, startDate: '', endDate: '' })
  const [editingPromoId, setEditingPromoId] = useState(null)
  const [assignForm, setAssignForm] = useState({ homestayId: '', staffId: '' })
  const [userForm, setUserForm] = useState(EMPTY_USER_FORM)
  const [editingUserId, setEditingUserId] = useState(null)
  const [serviceForm, setServiceForm] = useState(EMPTY_SERVICE_FORM)
  const [editingServiceId, setEditingServiceId] = useState(null)
  const [expandedInvoiceId, setExpandedInvoiceId] = useState(null)
  const [expandedServiceId, setExpandedServiceId] = useState(null)
  const [serviceDraft, setServiceDraft] = useState({})
  const [bookingFilter, setBookingFilter] = useState('all')
  const [bookingQuery, setBookingQuery] = useState('')

  useEffect(() => {
    document.title = 'Quản trị — Homestay Nhà Bống'
  }, [])

  const fetchAdminData = useCallback(async () => {
    const scopeParams = isAdmin
      ? { includeInactive: 'true' }
      : { includeInactive: 'true', assignedOnly: 'true' }
    const [bookRes, stayRes, roomRes, typeRes, amenityRes, svcRes] = await Promise.all([
      bookingApi.listAll(),
      homestayApi.list(scopeParams),
      roomApi.list(scopeParams),
      roomApi.types(),
      roomApi.amenities(),
      serviceApi.list(isAdmin ? { includeInactive: 'true' } : undefined).catch(() => ({ data: [] })),
    ])
    const extra = isAdmin
      ? await Promise.all([
          adminApi.dashboard(),
          userApi.listUsers(),
          promotionApi.list(),
          homestayApi.listStaffAssignments(),
          reviewApi.listAll(),
        ])
      : null

    return { bookRes, stayRes, roomRes, typeRes, amenityRes, svcRes, extra }
  }, [isAdmin])

  const loadData = useCallback(async () => {
    if (!isStaffOrAdmin) return
    setLoading(true)
    setError('')
    try {
      const { bookRes, stayRes, roomRes, typeRes, amenityRes, svcRes, extra } = await fetchAdminData()
      setBookings(bookRes.data || [])
      setHomestays(stayRes.data || [])
      setRooms(roomRes.data || [])
      setRoomTypes(typeRes.data || [])
      setAmenities(amenityRes.data || [])
      setServices(svcRes.data || [])

      if (extra) {
        const [dashRes, userRes, promoRes, assignRes, revRes] = extra
        setDashboard(dashRes.data)
        setUsers(userRes.data || [])
        setPromotions(promoRes.data || [])
        setAssignments(assignRes.data || [])
        setReviews(revRes.data || [])
      }
    } catch (err) {
      setError(err.message || 'Không thể tải dữ liệu quản trị.')
    } finally {
      setLoading(false)
    }
  }, [fetchAdminData, isStaffOrAdmin])

  useEffect(() => {
    if (!isStaffOrAdmin) return undefined
    let active = true
    fetchAdminData()
      .then(({ bookRes, stayRes, roomRes, typeRes, amenityRes, svcRes, extra }) => {
        if (!active) return
        setBookings(bookRes.data || [])
        setHomestays(stayRes.data || [])
        setRooms(roomRes.data || [])
        setRoomTypes(typeRes.data || [])
        setAmenities(amenityRes.data || [])
        setServices(svcRes.data || [])

        if (extra) {
          const [dashRes, userRes, promoRes, assignRes, revRes] = extra
          setDashboard(dashRes.data)
          setUsers(userRes.data || [])
          setPromotions(promoRes.data || [])
          setAssignments(assignRes.data || [])
          setReviews(revRes.data || [])
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Không thể tải dữ liệu quản trị.')
      })
    return () => {
      active = false
    }
  }, [fetchAdminData, isStaffOrAdmin])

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

  async function handleSubmitHomestay(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    try {
      if (editingStayId) {
        await homestayApi.update(editingStayId, stayForm)
        setNotice(`Đã cập nhật homestay #${editingStayId}.`)
      } else {
        await homestayApi.create(stayForm)
        setNotice('Đã thêm homestay mới.')
      }
      setStayForm(EMPTY_STAY_FORM)
      setEditingStayId(null)
      loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  function startEditHomestay(stay) {
    setEditingStayId(stay.homestay_id)
    setStayForm({
      name: stay.name || '',
      address: stay.address || '',
      city: stay.city || '',
      district: stay.district || '',
      description: stay.description || '',
      imageUrl: stay.image_url || '',
    })
  }

  async function handleDeleteHomestay(stay) {
    if (!window.confirm(`Xóa homestay "${stay.name}"?`)) return
    setError('')
    setNotice('')
    try {
      await homestayApi.remove(stay.homestay_id)
      if (editingStayId === stay.homestay_id) {
        setEditingStayId(null)
        setStayForm(EMPTY_STAY_FORM)
      }
      setNotice(`Đã xóa homestay "${stay.name}".`)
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

  function toggleRoomAmenity(amenityId) {
    setRoomForm((prev) => {
      const exists = prev.amenityIds.includes(amenityId)
      return {
        ...prev,
        amenityIds: exists
          ? prev.amenityIds.filter((id) => id !== amenityId)
          : [...prev.amenityIds, amenityId],
      }
    })
  }

  async function handleSubmitRoom(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    try {
      const payload = {
        homestayId: Number(roomForm.homestayId),
        roomTypeId: Number(roomForm.roomTypeId),
        roomName: roomForm.roomName,
        price: Number(roomForm.price),
        capacity: Number(roomForm.capacity),
        imageUrl: roomForm.imageUrl.trim(),
        status: roomForm.status,
        amenityIds: roomForm.amenityIds,
      }

      if (editingRoomId) {
        await roomApi.update(editingRoomId, payload)
        setNotice(`Đã cập nhật phòng #${editingRoomId}.`)
      } else {
        await roomApi.create(payload)
        setNotice('Đã thêm phòng mới.')
      }
      setRoomForm(EMPTY_ROOM_FORM)
      setEditingRoomId(null)
      loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  function startEditRoom(room) {
    const matchedIds = amenities
      .filter((a) => Array.isArray(room.amenities) && room.amenities.includes(a.name))
      .map((a) => a.amenity_id)
    setEditingRoomId(room.room_id)
    setRoomForm({
      homestayId: String(room.homestay_id),
      roomTypeId: String(room.room_type_id),
      roomName: room.room_name || '',
      price: String(room.price || ''),
      capacity: Number(room.capacity || 1),
      imageUrl: room.image_url || '',
      status: room.status || 'available',
      amenityIds: matchedIds,
    })
  }

  async function handleDeleteRoom(room) {
    if (!window.confirm(`Xóa phòng "${room.room_name}"?`)) return
    setError('')
    setNotice('')
    try {
      await roomApi.remove(room.room_id)
      if (editingRoomId === room.room_id) {
        setEditingRoomId(null)
        setRoomForm(EMPTY_ROOM_FORM)
      }
      setNotice(`Đã xóa phòng "${room.room_name}".`)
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

  async function handleSubmitUser(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    try {
      if (editingUserId) {
        const payload = {
          fullName: userForm.fullName,
          email: userForm.email,
          phone: userForm.phone.trim(),
          role: userForm.role,
          status: userForm.status,
        }
        if (userForm.password) payload.password = userForm.password
        await userApi.updateUserByAdmin(editingUserId, payload)
        setNotice(`Đã cập nhật người dùng #${editingUserId}.`)
      } else {
        await userApi.createUserByAdmin({
          fullName: userForm.fullName,
          email: userForm.email,
          phone: userForm.phone.trim() || undefined,
          password: userForm.password,
          role: 'staff',
        })
        setNotice('Đã tạo tài khoản nhân viên mới.')
      }
      setUserForm(EMPTY_USER_FORM)
      setEditingUserId(null)
      loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  function startEditUser(target) {
    setEditingUserId(target.user_id)
    setUserForm({
      fullName: target.full_name || '',
      email: target.email || '',
      phone: target.phone || '',
      password: '',
      role: target.role || 'customer',
      status: target.status || 'active',
    })
  }

  async function handleDeleteUser(target) {
    if (!window.confirm(`Xóa người dùng "${target.full_name}" (${target.email})?`)) return
    setError('')
    setNotice('')
    try {
      await userApi.deleteUserByAdmin(target.user_id)
      if (editingUserId === target.user_id) {
        setEditingUserId(null)
        setUserForm(EMPTY_USER_FORM)
      }
      setNotice(`Đã xóa người dùng "${target.full_name}".`)
      loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleSubmitPromo(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    try {
      const payload = {
        ...promoForm,
        discount: Number(promoForm.discount),
      }
      if (editingPromoId) {
        await promotionApi.update(editingPromoId, payload)
        setNotice(`Đã cập nhật mã ${payload.code.toUpperCase()}.`)
      } else {
        await promotionApi.create(payload)
        setNotice('Đã tạo mã khuyến mãi.')
      }
      setPromoForm({ code: '', discount: 10, startDate: '', endDate: '' })
      setEditingPromoId(null)
      loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  function startEditPromo(p) {
    setEditingPromoId(p.promotion_id)
    setPromoForm({
      code: p.code || '',
      discount: Number(p.discount ?? 10),
      startDate: toInputDate(p.start_date),
      endDate: toInputDate(p.end_date),
    })
  }

  async function handleDeletePromo(id) {
    setError('')
    setNotice('')
    try {
      await promotionApi.remove(id)
      if (editingPromoId === id) {
        setEditingPromoId(null)
        setPromoForm({ code: '', discount: 10, startDate: '', endDate: '' })
      }
      setNotice('Đã xóa mã khuyến mãi.')
      loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleAssignStaff(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    try {
      await homestayApi.assignStaff(Number(assignForm.homestayId), Number(assignForm.staffId))
      setAssignForm({ homestayId: '', staffId: '' })
      setNotice('Đã phân công nhân viên.')
      loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleUnassignStaff(homestayId, staffId) {
    setError('')
    setNotice('')
    try {
      await homestayApi.unassignStaff(homestayId, staffId)
      setNotice('Đã hủy phân công nhân viên.')
      loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleDeleteReview(reviewId) {
    if (!window.confirm('Xóa đánh giá này?')) return
    setError('')
    setNotice('')
    try {
      await reviewApi.remove(reviewId)
      setNotice('Đã xóa đánh giá.')
      loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleSubmitService(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    try {
      const payload = {
        name: serviceForm.name,
        price: Number(serviceForm.price),
        unit: serviceForm.unit.trim() || 'lượt',
        description: serviceForm.description,
        status: serviceForm.status,
      }
      if (editingServiceId) {
        await serviceApi.update(editingServiceId, payload)
        setNotice(`Đã cập nhật dịch vụ "${payload.name}".`)
      } else {
        await serviceApi.create(payload)
        setNotice(`Đã thêm dịch vụ "${payload.name}".`)
      }
      setServiceForm(EMPTY_SERVICE_FORM)
      setEditingServiceId(null)
      loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  function startEditService(svc) {
    setEditingServiceId(svc.service_id)
    setServiceForm({
      name: svc.name || '',
      price: svc.price ?? '',
      unit: svc.unit || 'lượt',
      description: svc.description || '',
      status: svc.status || 'active',
    })
  }

  async function handleToggleServiceStatus(svc) {
    const nextStatus = svc.status === 'active' ? 'inactive' : 'active'
    setError('')
    setNotice('')
    try {
      await serviceApi.update(svc.service_id, {
        name: svc.name,
        price: Number(svc.price),
        unit: svc.unit,
        description: svc.description || '',
        status: nextStatus,
      })
      setNotice(`Đã ${nextStatus === 'active' ? 'mở lại' : 'tạm ngừng'} dịch vụ "${svc.name}".`)
      loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleDeleteService(svc) {
    if (!window.confirm(`Xóa dịch vụ "${svc.name}"?`)) return
    setError('')
    setNotice('')
    try {
      await serviceApi.remove(svc.service_id)
      if (editingServiceId === svc.service_id) {
        setEditingServiceId(null)
        setServiceForm(EMPTY_SERVICE_FORM)
      }
      setNotice(`Đã xóa dịch vụ "${svc.name}".`)
      loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  function toggleBookingService(serviceId) {
    setServiceDraft((prev) => {
      if (prev[serviceId]) {
        const next = { ...prev }
        delete next[serviceId]
        return next
      }
      return { ...prev, [serviceId]: 1 }
    })
  }

  async function handleAddBookingServices(bookingId) {
    const items = Object.entries(serviceDraft)
      .filter(([, qty]) => Number(qty) > 0)
      .map(([serviceId, qty]) => ({ serviceId: Number(serviceId), quantity: Number(qty) }))
    if (items.length === 0) {
      setError('Vui lòng chọn ít nhất một dịch vụ.')
      return
    }
    setError('')
    setNotice('')
    try {
      await bookingApi.addServices(bookingId, items)
      setExpandedServiceId(null)
      setServiceDraft({})
      setNotice(`Đã thêm dịch vụ cho đơn #${bookingId}.`)
      loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  const today = todayIsoDate()
  const activeServices = services.filter((s) => s.status === 'active')
  const checkInTodayCount = bookings.filter(
    (b) => String(b.check_in).slice(0, 10) === today && ['pending', 'confirmed'].includes(b.status),
  ).length
  const checkOutTodayCount = bookings.filter(
    (b) => String(b.check_out).slice(0, 10) === today && b.status === 'checked_in',
  ).length
  const inHouseCount = bookings.filter((b) => b.status === 'checked_in').length
  const pendingCount = bookings.filter((b) => b.status === 'pending').length

  const normalizedQuery = bookingQuery.trim().toLowerCase()
  const filteredBookings = bookings.filter((b) => {
    if (bookingFilter === 'checkin_today') {
      if (!(String(b.check_in).slice(0, 10) === today && ['pending', 'confirmed'].includes(b.status))) {
        return false
      }
    } else if (bookingFilter === 'checkout_today') {
      if (!(String(b.check_out).slice(0, 10) === today && b.status === 'checked_in')) {
        return false
      }
    } else if (bookingFilter === 'paid') {
      if (b.payment?.status !== 'completed') return false
    } else if (bookingFilter !== 'all' && b.status !== bookingFilter) {
      return false
    }

    if (!normalizedQuery) return true
    return (
      String(b.booking_id).includes(normalizedQuery) ||
      (b.customer_name || '').toLowerCase().includes(normalizedQuery) ||
      (b.customer_email || '').toLowerCase().includes(normalizedQuery) ||
      (b.customer_phone || '').toLowerCase().includes(normalizedQuery) ||
      (b.homestay_name || '').toLowerCase().includes(normalizedQuery)
    )
  })

  function handleExportCsv() {
    const header = [
      'Mã đơn',
      'Khách hàng',
      'Email',
      'SĐT',
      'Homestay',
      'Phòng',
      'Dịch vụ',
      'Nhận phòng',
      'Trả phòng',
      'Tổng tiền (VND)',
      'Trạng thái đơn',
      'Phương thức TT',
      'Trạng thái TT',
    ]
    const lines = [
      header.map(csvCell).join(','),
      ...bookings.map((b) =>
        [
          `#${b.booking_id}`,
          b.customer_name,
          b.customer_email,
          b.customer_phone || '',
          b.homestay_name,
          (b.rooms || []).map((r) => r.room_name).join(' + '),
          (b.services || []).map((s) => `${s.name} x${s.quantity}`).join(' + '),
          toInputDate(b.check_in),
          toInputDate(b.check_out),
          Math.round(Number(b.total_price || 0)),
          bookingStatusLabel(b.status),
          b.payment ? paymentMethodLabel(b.payment.method) : '',
          b.payment ? paymentStatusLabel(b.payment.status) : '',
        ]
          .map(csvCell)
          .join(','),
      ),
    ]
    const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `nhabong-bao-cao-${today}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const monthlyMap = new Map()
  for (const row of dashboard?.revenueMonthly || []) {
    const d = new Date(row.month)
    if (Number.isNaN(d.getTime())) continue
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const label = `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
    const curr = monthlyMap.get(key) || { key, label, total: 0 }
    curr.total += Number(row.total_revenue || 0)
    monthlyMap.set(key, curr)
  }
  const monthlySeries = Array.from(monthlyMap.values()).sort((a, b) => a.key.localeCompare(b.key))
  const maxMonthlyRevenue = Math.max(...monthlySeries.map((m) => m.total), 1)

  const staffUsers = users.filter((u) => u.role === 'staff' && u.status === 'active')

  return (
    <section className="container dash">
      <div className="dash-head">
        <div>
          <p className="eyebrow">Quản trị · {user.role}</p>
          <h1>Bảng điều khiển Homestay Nhà Bống</h1>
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
        {isAdmin && (
          <button type="button" className={tab === 'services' ? 'chip is-on' : 'chip'} onClick={() => setTab('services')}>
            Dịch vụ ({services.length})
          </button>
        )}
        {isAdmin && (
          <button type="button" className={tab === 'staff' ? 'chip is-on' : 'chip'} onClick={() => setTab('staff')}>
            Phân công ({assignments.length})
          </button>
        )}
        {isAdmin && (
          <button type="button" className={tab === 'reviews' ? 'chip is-on' : 'chip'} onClick={() => setTab('reviews')}>
            Đánh giá ({reviews.length})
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

          <div className="dash-card chart-card">
            <div className="chart-head">
              <h2>Doanh thu theo tháng</h2>
              <button type="button" className="btn btn-line btn-sm" onClick={handleExportCsv}>
                Xuất báo cáo CSV
              </button>
            </div>
            {monthlySeries.length === 0 ? (
              <p className="form-note">Chưa có giao dịch hoàn tất để thống kê theo tháng.</p>
            ) : (
              <div className="bar-list">
                {monthlySeries.map((m) => (
                  <div key={m.key} className="bar-row">
                    <span className="bar-label">{m.label}</span>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{ width: `${Math.max(4, Math.round((m.total / maxMonthlyRevenue) * 100))}%` }}
                      />
                    </div>
                    <span className="bar-val">{formatPrice(m.total)}</span>
                  </div>
                ))}
              </div>
            )}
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
          {!isAdmin && (
            <p className="form-note">
              {homestays.length > 0
                ? `Cơ sở đang phụ trách: ${homestays.map((h) => h.name).join(', ')}`
                : 'Bạn chưa được Admin phân công quản lý cơ sở nào.'}
            </p>
          )}

          <div className="stat-grid">
            {[
              { id: 'checkin_today', label: 'Check-in hôm nay', value: checkInTodayCount },
              { id: 'checkout_today', label: 'Trả phòng hôm nay', value: checkOutTodayCount },
              { id: 'checked_in', label: 'Đang có khách ở', value: inHouseCount },
              { id: 'pending', label: 'Chờ xác nhận', value: pendingCount },
            ].map((card) => {
              const active = bookingFilter === card.id
              return (
                <button
                  key={card.id}
                  type="button"
                  className={active ? 'stat-card stat-card-btn is-on' : 'stat-card stat-card-btn'}
                  onClick={() => setBookingFilter(active ? 'all' : card.id)}
                >
                  <p className="stat-label">{card.label}</p>
                  <p className="stat-value">{card.value}</p>
                </button>
              )
            })}
          </div>

          <div className="item-top">
            <div className="filter-row">
              {[
                { id: 'all', label: `Tất cả (${bookings.length})` },
                { id: 'pending', label: 'Chờ xác nhận' },
                { id: 'confirmed', label: 'Đã xác nhận' },
                { id: 'checked_in', label: 'Đang ở' },
                { id: 'completed', label: 'Hoàn thành' },
                { id: 'cancelled', label: 'Đã hủy' },
                { id: 'paid', label: 'Đã thanh toán' },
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
            <input
              type="search"
              className="ops-search"
              placeholder="Tìm mã đơn, tên hoặc SĐT khách..."
              value={bookingQuery}
              onChange={(e) => setBookingQuery(e.target.value)}
            />
          </div>

          {filteredBookings.length === 0 ? (
            <div className="dash-card">
              <p className="form-note">Không có đơn đặt phòng nào khớp bộ lọc.</p>
            </div>
          ) : (
            filteredBookings.map((b) => (
              <article key={b.booking_id} className="item-card">
                <div className="item-top">
                  <div>
                    <strong>
                      #{b.booking_id} · {b.customer_name} ({b.customer_phone || b.customer_email})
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
                {(b.services || []).length > 0 && (
                  <p className="form-note">
                    Dịch vụ: {b.services.map((s) => (s.quantity > 1 ? `${s.name} (×${s.quantity})` : s.name)).join(', ')}
                  </p>
                )}
                {b.payment && (
                  <p className="form-note">
                    Thanh toán: {paymentMethodLabel(b.payment.method)} · {paymentStatusLabel(b.payment.status)}
                    {b.payment.payment_id ? ` · #PAY-${b.payment.payment_id}` : ''}
                  </p>
                )}
                <div className="item-actions">
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    onClick={() =>
                      setExpandedInvoiceId((curr) => (curr === b.booking_id ? null : b.booking_id))
                    }
                  >
                    {expandedInvoiceId === b.booking_id ? 'Ẩn hóa đơn' : 'Xem / In hóa đơn'}
                  </button>
                  {['pending', 'confirmed', 'checked_in'].includes(b.status) && activeServices.length > 0 && (
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => {
                        setServiceDraft({})
                        setExpandedServiceId((curr) => (curr === b.booking_id ? null : b.booking_id))
                      }}
                    >
                      {expandedServiceId === b.booking_id ? 'Đóng dịch vụ' : 'Thêm dịch vụ'}
                    </button>
                  )}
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
                      Trả phòng / Hoàn thành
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
                {expandedServiceId === b.booking_id && (
                  <div className="svc-picker-box">
                    <strong>Thêm dịch vụ cho đơn #{b.booking_id}</strong>
                    <div className="svc-picker-grid">
                      {activeServices.map((svc) => {
                        const checked = Number(serviceDraft[svc.service_id] || 0) > 0
                        return (
                          <label key={svc.service_id} className={checked ? 'svc-picker-item svc-picker-label is-on' : 'svc-picker-item svc-picker-label'}>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleBookingService(svc.service_id)}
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
                        onClick={() => handleAddBookingServices(b.booking_id)}
                      >
                        Xác nhận thêm dịch vụ
                      </button>
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        onClick={() => {
                          setExpandedServiceId(null)
                          setServiceDraft({})
                        }}
                      >
                        Đóng
                      </button>
                    </div>
                  </div>
                )}
                {expandedInvoiceId === b.booking_id && <PaymentPanel booking={b} readOnly />}
              </article>
            ))
          )}
        </div>
      )}

      {tab === 'homestays' && isAdmin && (
        <div className="dash-grid">
          <div className="dash-card">
            <h2>{editingStayId ? `Sửa homestay #${editingStayId}` : 'Thêm homestay'}</h2>
            <form className="dash-form" onSubmit={handleSubmitHomestay}>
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
              <label className="field">
                <span>Link ảnh (URL tùy chọn)</span>
                <input
                  type="url"
                  placeholder="https://..."
                  value={stayForm.imageUrl}
                  onChange={(e) => setStayForm({ ...stayForm, imageUrl: e.target.value })}
                />
              </label>
              <div className="item-actions">
                <button type="submit" className="btn btn-dark">
                  {editingStayId ? 'Lưu cập nhật' : 'Thêm homestay'}
                </button>
                {editingStayId && (
                  <button
                    type="button"
                    className="btn btn-line"
                    onClick={() => {
                      setEditingStayId(null)
                      setStayForm(EMPTY_STAY_FORM)
                    }}
                  >
                    Hủy sửa
                  </button>
                )}
              </div>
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
                  <button type="button" className="btn btn-line btn-sm" onClick={() => startEditHomestay(stay)}>
                    Sửa
                  </button>
                  <button type="button" className="btn btn-line btn-sm" onClick={() => handleToggleHomestayStatus(stay)}>
                    {stay.status === 'active' ? 'Tạm ngừng' : 'Kích hoạt'}
                  </button>
                  <button type="button" className="btn btn-line btn-sm" onClick={() => handleDeleteHomestay(stay)}>
                    Xóa
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === 'rooms' && (
        <div className={isAdmin ? 'dash-grid' : 'item-list'}>
          {isAdmin && (
            <div className="dash-card">
              <h2>{editingRoomId ? `Sửa phòng #${editingRoomId}` : 'Thêm phòng'}</h2>
              <form className="dash-form" onSubmit={handleSubmitRoom}>
                <label className="field">
                  <span>Homestay</span>
                  <select
                    value={roomForm.homestayId}
                    onChange={(e) => setRoomForm({ ...roomForm, homestayId: e.target.value })}
                    disabled={Boolean(editingRoomId)}
                    required
                  >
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
                <label className="field">
                  <span>Link ảnh phòng (URL tùy chọn)</span>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={roomForm.imageUrl}
                    onChange={(e) => setRoomForm({ ...roomForm, imageUrl: e.target.value })}
                  />
                </label>
                <div className="field">
                  <span>Tiện nghi</span>
                  <div className="check-grid">
                    {amenities.map((a) => {
                      const checked = roomForm.amenityIds.includes(a.amenity_id)
                      return (
                        <label key={a.amenity_id} className={checked ? 'check-pill is-on' : 'check-pill'}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRoomAmenity(a.amenity_id)}
                          />
                          <span>{a.name}</span>
                        </label>
                      )
                    })}
                  </div>
                </div>
                <div className="item-actions">
                  <button type="submit" className="btn btn-dark">
                    {editingRoomId ? 'Lưu cập nhật' : 'Thêm phòng'}
                  </button>
                  {editingRoomId && (
                    <button
                      type="button"
                      className="btn btn-line"
                      onClick={() => {
                        setEditingRoomId(null)
                        setRoomForm(EMPTY_ROOM_FORM)
                      }}
                    >
                      Hủy sửa
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}

          <div className="item-list">
            {!isAdmin && (
              <p className="form-note">
                {homestays.length > 0
                  ? `Phòng thuộc cơ sở đang phụ trách (${homestays.map((h) => h.name).join(', ')}). Nhân viên chỉ bật/tắt trạng thái bảo trì khi dọn phòng hoặc sửa chữa.`
                  : 'Bạn chưa được Admin phân công quản lý homestay nào.'}
              </p>
            )}
            {rooms.length === 0 ? (
              <div className="dash-card">
                <p className="form-note">Chưa có phòng nào trong phạm vi quản lý.</p>
              </div>
            ) : (
              rooms.map((room) => (
                <article key={room.room_id} className="item-card">
                  <div className="item-top">
                    <strong>{room.room_name} · {room.homestay_name}</strong>
                    <span className="badge">{adminRoomStatusLabel(room.status)}</span>
                  </div>
                  <p className="form-note">
                    {room.room_type} · {room.capacity} khách · {formatPrice(room.price)} / đêm
                    {room.amenities?.length ? ` · ${room.amenities.join(', ')}` : ''}
                  </p>
                  <div className="item-actions">
                    {room.status === 'occupied' ? (
                      <span className="form-note">Đang có khách lưu trú</span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        onClick={() =>
                          handleRoomStatusChange(
                            room.room_id,
                            room.status === 'maintenance' ? 'available' : 'maintenance',
                          )
                        }
                      >
                        {room.status === 'maintenance' ? 'Mở lại phòng' : 'Bảo trì'}
                      </button>
                    )}
                    {isAdmin && (
                      <>
                        <button type="button" className="btn btn-line btn-sm" onClick={() => startEditRoom(room)}>
                          Sửa
                        </button>
                        <button type="button" className="btn btn-line btn-sm" onClick={() => handleDeleteRoom(room)}>
                          Xóa
                        </button>
                      </>
                    )}
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'users' && isAdmin && (
        <div className="dash-grid">
          <div className="dash-card">
            <h2>{editingUserId ? `Sửa người dùng #${editingUserId}` : 'Thêm tài khoản nhân viên'}</h2>
            <form className="dash-form" onSubmit={handleSubmitUser}>
              <label className="field">
                <span>Họ và tên</span>
                <input value={userForm.fullName} onChange={(e) => setUserForm({ ...userForm, fullName: e.target.value })} required />
              </label>
              <label className="field">
                <span>Email</span>
                <input type="email" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} required />
              </label>
              <div className="dash-form-row">
                <label className="field">
                  <span>Số điện thoại</span>
                  <input type="tel" value={userForm.phone} onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })} />
                </label>
                {editingUserId ? (
                  <label className="field">
                    <span>Vai trò</span>
                    <select
                      value={userForm.role}
                      onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                      disabled={editingUserId === user.user_id}
                    >
                      <option value="staff">staff (Nhân viên)</option>
                      <option value="customer">customer (Khách hàng)</option>
                      <option value="admin">admin (Quản trị viên)</option>
                    </select>
                  </label>
                ) : (
                  <label className="field">
                    <span>Vai trò</span>
                    <input value="Nhân viên (staff)" disabled />
                  </label>
                )}
              </div>
              {editingUserId && (
                <label className="field">
                  <span>Trạng thái</span>
                  <select
                    value={userForm.status}
                    onChange={(e) => setUserForm({ ...userForm, status: e.target.value })}
                    disabled={editingUserId === user.user_id}
                  >
                    <option value="active">active</option>
                    <option value="banned">banned</option>
                  </select>
                </label>
              )}
              <label className="field">
                <span>{editingUserId ? 'Mật khẩu mới (để trống nếu không đổi)' : 'Mật khẩu (tối thiểu 6 ký tự)'}</span>
                <input
                  type="password"
                  minLength={editingUserId ? undefined : 6}
                  value={userForm.password}
                  onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                  required={!editingUserId}
                />
              </label>
              <div className="item-actions">
                <button type="submit" className="btn btn-dark">
                  {editingUserId ? 'Lưu cập nhật' : 'Tạo tài khoản'}
                </button>
                {editingUserId && (
                  <button
                    type="button"
                    className="btn btn-line"
                    onClick={() => {
                      setEditingUserId(null)
                      setUserForm(EMPTY_USER_FORM)
                    }}
                  >
                    Hủy sửa
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Họ tên</th>
                  <th>Email</th>
                  <th>Vai trò</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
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
                    <td>
                      <div className="item-actions">
                        <button type="button" className="btn btn-line btn-sm" onClick={() => startEditUser(u)}>
                          Sửa
                        </button>
                        {u.user_id !== user.user_id && (
                          <button type="button" className="btn btn-line btn-sm" onClick={() => handleDeleteUser(u)}>
                            Xóa
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'promotions' && isAdmin && (
        <div className="dash-grid">
          <div className="dash-card">
            <h2>{editingPromoId ? `Sửa mã #${editingPromoId}` : 'Tạo mã khuyến mãi'}</h2>
            <form className="dash-form" onSubmit={handleSubmitPromo}>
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
              <div className="item-actions">
                <button type="submit" className="btn btn-dark">
                  {editingPromoId ? 'Lưu cập nhật' : 'Tạo mã'}
                </button>
                {editingPromoId && (
                  <button
                    type="button"
                    className="btn btn-line"
                    onClick={() => {
                      setEditingPromoId(null)
                      setPromoForm({ code: '', discount: 10, startDate: '', endDate: '' })
                    }}
                  >
                    Hủy sửa
                  </button>
                )}
              </div>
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
                  <button type="button" className="btn btn-line btn-sm" onClick={() => startEditPromo(p)}>
                    Sửa
                  </button>
                  <button type="button" className="btn btn-line btn-sm" onClick={() => handleDeletePromo(p.promotion_id)}>
                    Xóa mã
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === 'services' && isAdmin && (
        <div className="dash-grid">
          <div className="dash-card">
            <h2>{editingServiceId ? `Sửa dịch vụ #${editingServiceId}` : 'Thêm dịch vụ mới'}</h2>
            <form className="dash-form" onSubmit={handleSubmitService}>
              <label className="field">
                <span>Tên dịch vụ</span>
                <input
                  value={serviceForm.name}
                  onChange={(e) => setServiceForm({ ...serviceForm, name: e.target.value })}
                  placeholder="VD: Đưa đón sân bay"
                  required
                />
              </label>
              <div className="dash-form-row">
                <label className="field">
                  <span>Đơn giá (VNĐ)</span>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={serviceForm.price}
                    onChange={(e) => setServiceForm({ ...serviceForm, price: e.target.value })}
                    required
                  />
                </label>
                <label className="field">
                  <span>Đơn vị tính</span>
                  <input
                    value={serviceForm.unit}
                    onChange={(e) => setServiceForm({ ...serviceForm, unit: e.target.value })}
                    placeholder="lượt / ngày / suất"
                    required
                  />
                </label>
              </div>
              <label className="field">
                <span>Trạng thái</span>
                <select
                  value={serviceForm.status}
                  onChange={(e) => setServiceForm({ ...serviceForm, status: e.target.value })}
                >
                  <option value="active">Đang phục vụ (active)</option>
                  <option value="inactive">Tạm ngừng (inactive)</option>
                </select>
              </label>
              <label className="field">
                <span>Mô tả ngắn</span>
                <textarea
                  rows="3"
                  value={serviceForm.description}
                  onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })}
                  placeholder="Chi tiết dịch vụ để khách hàng nắm rõ..."
                />
              </label>
              <div className="item-actions">
                <button type="submit" className="btn btn-dark">
                  {editingServiceId ? 'Lưu cập nhật' : 'Thêm dịch vụ'}
                </button>
                {editingServiceId && (
                  <button
                    type="button"
                    className="btn btn-line"
                    onClick={() => {
                      setEditingServiceId(null)
                      setServiceForm(EMPTY_SERVICE_FORM)
                    }}
                  >
                    Hủy sửa
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="item-list">
            {services.length === 0 ? (
              <div className="dash-card"><p className="form-note">Chưa có dịch vụ nào.</p></div>
            ) : (
              services.map((svc) => (
                <article key={svc.service_id} className="item-card">
                  <div className="item-top">
                    <strong>
                      {svc.name} · {formatPrice(svc.price)} / {svc.unit}
                    </strong>
                    <span className="badge">
                      {svc.status === 'active' ? 'Đang phục vụ' : 'Tạm ngừng'}
                    </span>
                  </div>
                  {svc.description && <p className="form-note">{svc.description}</p>}
                  <div className="item-actions">
                    <button type="button" className="btn btn-line btn-sm" onClick={() => startEditService(svc)}>
                      Sửa
                    </button>
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => handleToggleServiceStatus(svc)}
                    >
                      {svc.status === 'active' ? 'Tạm ngừng' : 'Mở lại'}
                    </button>
                    <button type="button" className="btn btn-line btn-sm" onClick={() => handleDeleteService(svc)}>
                      Xóa
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'staff' && isAdmin && (
        <div className="dash-grid">
          <div className="dash-card">
            <h2>Phân công nhân viên</h2>
            <form className="dash-form" onSubmit={handleAssignStaff}>
              <label className="field">
                <span>Homestay</span>
                <select value={assignForm.homestayId} onChange={(e) => setAssignForm({ ...assignForm, homestayId: e.target.value })} required>
                  <option value="">Chọn homestay</option>
                  {homestays.map((h) => (
                    <option key={h.homestay_id} value={h.homestay_id}>{h.name}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Nhân viên (role: staff)</span>
                <select value={assignForm.staffId} onChange={(e) => setAssignForm({ ...assignForm, staffId: e.target.value })} required>
                  <option value="">Chọn nhân viên</option>
                  {staffUsers.map((s) => (
                    <option key={s.user_id} value={s.user_id}>{s.full_name} ({s.email})</option>
                  ))}
                </select>
              </label>
              <button type="submit" className="btn btn-dark">Phân công</button>
            </form>
          </div>

          <div className="item-list">
            {assignments.map((a) => (
              <article key={a.assignment_id} className="item-card">
                <div className="item-top">
                  <strong>{a.staff_name}</strong>
                  <span className="badge">{a.homestay_name}</span>
                </div>
                <p className="form-note">{a.staff_email} · Phân công ngày {formatDate(a.assigned_at)}</p>
                <div className="item-actions">
                  <button type="button" className="btn btn-line btn-sm" onClick={() => handleUnassignStaff(a.homestay_id, a.staff_id)}>
                    Hủy phân công
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === 'reviews' && isAdmin && (
        <div className="item-list">
          {reviews.length === 0 ? (
            <div className="dash-card"><p className="form-note">Chưa có đánh giá nào.</p></div>
          ) : (
            reviews.map((rv) => (
              <article key={rv.review_id} className="item-card">
                <div className="item-top">
                  <strong>{rv.customer_name} · {rv.homestay_name}</strong>
                  <span className="badge">{rv.rating}/5 ★</span>
                </div>
                <p>{rv.comment || 'Không có nhận xét'}</p>
                <p className="form-note">Đơn #{rv.booking_id} · {formatDate(rv.created_at)}</p>
                <div className="item-actions">
                  <button type="button" className="btn btn-line btn-sm" onClick={() => handleDeleteReview(rv.review_id)}>
                    Xóa đánh giá
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      )}
    </section>
  )
}

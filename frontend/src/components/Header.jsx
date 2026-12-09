import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import './Header.css'

const guestLinks = [
  { to: '/', label: 'Trang chủ', end: true },
  { to: '/rooms', label: 'Phòng' },
  { to: '/#dich-vu', label: 'Dịch vụ' },
  { to: '/#uu-dai', label: 'Ưu đãi' },
  { to: '/#danh-gia', label: 'Đánh giá' },
  { to: '/#gioi-thieu', label: 'Giới thiệu' },
]

const adminLinks = [
  { tab: 'overview', label: 'Tổng quan' },
  { tab: 'bookings', label: 'Đơn đặt' },
  { tab: 'homestays', label: 'Homestay' },
  { tab: 'rooms', label: 'Phòng' },
  { tab: 'services', label: 'Dịch vụ' },
  { tab: 'promotions', label: 'Khuyến mãi' },
  { tab: 'reviews', label: 'Đánh giá' },
]

const staffLinks = [
  { tab: 'bookings', label: 'Đơn đặt' },
  { tab: 'rooms', label: 'Phòng' },
]

export default function Header() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const path = `${location.pathname}${location.search}${location.hash}`
  const [open, setOpen] = useState(false)
  const [openPath, setOpenPath] = useState(path)

  if (path !== openPath) {
    setOpenPath(path)
    setOpen(false)
  }

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  const isAdmin = user?.role === 'admin'
  const isStaffOrAdmin = isAdmin || user?.role === 'staff'
  const manageLinks = isAdmin ? adminLinks : staffLinks
  const activeManageTab =
    isStaffOrAdmin && location.pathname === '/admin'
      ? new URLSearchParams(location.search).get('tab') || (isAdmin ? 'overview' : 'bookings')
      : ''

  return (
    <header className="site-header">
      <div className="container header-bar">
        <NavLink to={isStaffOrAdmin ? '/admin' : '/'} className="logo" aria-label="Homestay Nhà Bống">
          <span className="logo-mark">B</span>
          <span className="logo-name">Homestay Nhà Bống</span>
        </NavLink>

        <button
          type="button"
          className="menu-btn"
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen((value) => !value)}
        >
          <span className="sr-only">{open ? 'Đóng menu' : 'Mở menu'}</span>
          <span />
          <span />
        </button>

        <div id="site-nav" className={open ? 'header-panel is-open' : 'header-panel'}>
          <nav className="nav" aria-label="Chính">
            {isStaffOrAdmin
              ? manageLinks.map((item) => (
                  <NavLink
                    key={item.tab}
                    to={`/admin?tab=${item.tab}`}
                    className={activeManageTab === item.tab ? 'nav-link is-active' : 'nav-link'}
                  >
                    {item.label}
                  </NavLink>
                ))
              : guestLinks.map((link) =>
                  link.to.startsWith('/#') ? (
                    <Link
                      key={link.label}
                      to={link.to}
                      className={
                        location.pathname === '/' && location.hash === link.to.slice(1)
                          ? 'nav-link is-active'
                          : 'nav-link'
                      }
                    >
                      {link.label}
                    </Link>
                  ) : (
                    <NavLink
                      key={link.label}
                      to={link.to}
                      end={link.end}
                      className={({ isActive }) => (isActive ? 'nav-link is-active' : 'nav-link')}
                    >
                      {link.label}
                    </NavLink>
                  ),
                )}
          </nav>
          <div className="header-actions">
            {user ? (
              <>
                {isStaffOrAdmin ? (
                  <NavLink
                    to="/"
                    end
                    className={({ isActive }) => (isActive ? 'nav-link is-active' : 'nav-link')}
                  >
                    Trang chủ
                  </NavLink>
                ) : (
                  <NavLink
                    to="/profile"
                    className={({ isActive }) => (isActive ? 'nav-link is-active' : 'nav-link')}
                  >
                    Đơn của tôi
                  </NavLink>
                )}
                <NavLink to="/profile" className="text-link">
                  {user.full_name}
                </NavLink>
                <button type="button" className="btn btn-line btn-sm" onClick={handleLogout}>
                  Đăng xuất
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className="text-link">
                  Đăng nhập
                </NavLink>
                <NavLink to="/register" className="btn btn-dark">
                  Đăng ký
                </NavLink>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

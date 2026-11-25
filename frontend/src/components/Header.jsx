import { useEffect, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import './Header.css'

const links = [
  { to: '/', label: 'Trang chủ', end: true },
  { to: '/rooms', label: 'Phòng' },
  { to: '/#gioi-thieu', label: 'Giới thiệu' },
]

export default function Header() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const path = `${location.pathname}${location.hash}`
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

  return (
    <header className="site-header">
      <div className="container header-bar">
        <NavLink to="/" className="logo" aria-label="Mộc Stay, về trang chủ">
          <span className="logo-mark">M</span>
          <span className="logo-name">Mộc Stay</span>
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
            {links.map((link) =>
              link.to.startsWith('/#') ? (
                <a key={link.label} href={link.to} className="nav-link">
                  {link.label}
                </a>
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
            {user && (user.role === 'admin' || user.role === 'staff') && (
              <NavLink
                to="/admin"
                className={({ isActive }) => (isActive ? 'nav-link is-active' : 'nav-link')}
              >
                Quản trị
              </NavLink>
            )}
          </nav>
          <div className="header-actions">
            {user ? (
              <>
                <NavLink to="/profile" className="text-link">
                  {user.full_name}
                </NavLink>
                <button type="button" className="btn btn-line" onClick={handleLogout}>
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

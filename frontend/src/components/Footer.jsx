import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import './Footer.css'

const year = new Date().getFullYear()

export default function Footer() {
  const { user } = useAuth()
  const isStaffOrAdmin = user?.role === 'admin' || user?.role === 'staff'

  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <p className="footer-brand">Homestay Nhà Bống</p>
          <p className="footer-copy">
            Những căn nhà nhỏ, chọn vì ánh sáng và sự yên tĩnh. Đà Lạt, Hội An, Phú Quốc, Hà Nội.
          </p>
        </div>
        <div>
          <p className="footer-label">Khám phá</p>
          <Link to="/">Trang chủ</Link>
          <Link to={isStaffOrAdmin ? '/admin?tab=rooms' : '/rooms'}>
            {isStaffOrAdmin ? 'Quản lý phòng' : 'Danh sách phòng'}
          </Link>
          <a href="/#gioi-thieu">Giới thiệu</a>
        </div>
        <div>
          <p className="footer-label">Tài khoản</p>
          {user ? (
            <>
              <Link to="/profile">Trang cá nhân</Link>
              {(user.role === 'admin' || user.role === 'staff') && <Link to="/admin">Quản trị</Link>}
            </>
          ) : (
            <>
              <Link to="/login">Đăng nhập</Link>
              <Link to="/register">Đăng ký</Link>
            </>
          )}
        </div>
        <div>
          <p className="footer-label">Liên hệ</p>
          <p>hello@nhabong.vn</p>
          <p>08:00 – 21:00, mỗi ngày</p>
        </div>
      </div>
      <div className="container footer-base">
        <p>© {year} Homestay Nhà Bống</p>
        <p>Đặt phòng trực tuyến kết nối hệ thống Homestay Nhà Bống.</p>
      </div>
    </footer>
  )
}

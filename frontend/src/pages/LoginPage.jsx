import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import './AuthPage.css'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login, user } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const customFrom = location.state?.from

  useEffect(() => {
    document.title = 'Đăng nhập — Homestay Nhà Bống'
  }, [])

  useEffect(() => {
    if (user) {
      const target =
        customFrom || (user.role === 'admin' || user.role === 'staff' ? '/admin' : '/')
      navigate(target, { replace: true })
    }
  }, [user, navigate, customFrom])

  async function onSubmit(event) {
    event.preventDefault()
    if (!emailPattern.test(email)) {
      setError('Nhập email hợp lệ.')
      return
    }
    if (password.length < 6) {
      setError('Mật khẩu cần ít nhất 6 ký tự.')
      return
    }

    setError('')
    setSubmitting(true)
    try {
      const loggedIn = await login({ email, password })
      const target =
        customFrom || (loggedIn?.role === 'admin' || loggedIn?.role === 'staff' ? '/admin' : '/')
      navigate(target, { replace: true })
    } catch (err) {
      setError(err.message || 'Đăng nhập thất bại.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="auth">
      <div className="auth-visual">
        <p>Ở lại như về một căn nhà quen.</p>
      </div>
      <div className="auth-panel">
        <p className="eyebrow">Tài khoản</p>
        <h1>Đăng nhập</h1>
        <p className="auth-lead">Dùng email đã đăng ký để đặt phòng và theo dõi lịch sử lưu trú của bạn.</p>

        <form className="auth-form" onSubmit={onSubmit}>
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label className="field">
            <span>Mật khẩu</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button type="submit" className="btn btn-dark btn-block" disabled={submitting}>
            {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <p className="auth-alt">
          <Link to="/forgot-password">Quên mật khẩu?</Link> · Chưa có tài khoản?{' '}
          <Link to="/register">Đăng ký</Link>
        </p>
      </div>
    </section>
  )
}

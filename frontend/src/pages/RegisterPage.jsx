import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import './AuthPage.css'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function RegisterPage() {
  const navigate = useNavigate()
  const { register, user } = useAuth()
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirm: '',
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    document.title = 'Đăng ký — Homestay Nhà Bống'
  }, [])

  useEffect(() => {
    if (user) {
      navigate('/profile', { replace: true })
    }
  }, [user, navigate])

  function update(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function onSubmit(event) {
    event.preventDefault()
    if (form.fullName.trim().length < 2) {
      setError('Nhập họ và tên.')
      return
    }
    if (!emailPattern.test(form.email)) {
      setError('Nhập email hợp lệ.')
      return
    }
    if (form.phone && !/^[0-9+\s()-]{8,20}$/.test(form.phone)) {
      setError('Số điện thoại chưa đúng định dạng.')
      return
    }
    if (form.password.length < 6) {
      setError('Mật khẩu cần ít nhất 6 ký tự.')
      return
    }
    if (form.password !== form.confirm) {
      setError('Mật khẩu nhập lại chưa khớp.')
      return
    }

    setError('')
    setSubmitting(true)
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        password: form.password,
      })
      navigate('/profile', { replace: true })
    } catch (err) {
      setError(err.message || 'Đăng ký tài khoản thất bại.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="auth">
      <div className="auth-visual auth-visual-alt">
        <p>Một tài khoản cho những lần quay lại.</p>
      </div>
      <div className="auth-panel">
        <p className="eyebrow">Tài khoản</p>
        <h1>Đăng ký</h1>
        <p className="auth-lead">Tạo hồ sơ khách để đặt phòng, áp dụng ưu đãi và lưu lịch sử lưu trú.</p>

        <form className="auth-form" onSubmit={onSubmit}>
          <label className="field">
            <span>Họ và tên</span>
            <input name="fullName" autoComplete="name" value={form.fullName} onChange={update} />
          </label>
          <label className="field">
            <span>Email</span>
            <input name="email" type="email" autoComplete="email" value={form.email} onChange={update} />
          </label>
          <label className="field">
            <span>Số điện thoại</span>
            <input name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={update} />
          </label>
          <label className="field">
            <span>Mật khẩu</span>
            <input name="password" type="password" autoComplete="new-password" value={form.password} onChange={update} />
          </label>
          <label className="field">
            <span>Nhập lại mật khẩu</span>
            <input name="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={update} />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button type="submit" className="btn btn-dark btn-block" disabled={submitting}>
            {submitting ? 'Đang tạo tài khoản...' : 'Tạo tài khoản'}
          </button>
        </form>

        <p className="auth-alt">
          Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
        </p>
      </div>
    </section>
  )
}

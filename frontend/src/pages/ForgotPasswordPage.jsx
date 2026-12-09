import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { authApi } from '../api/authApi.js'
import './AuthPage.css'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function ForgotPasswordPage() {
  const [step, setStep] = useState(1)
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [issuedCode, setIssuedCode] = useState('')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [doneMsg, setDoneMsg] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    document.title = 'Quên mật khẩu — Homestay Nhà Bống'
  }, [])

  async function handleRequestCode(event) {
    event.preventDefault()
    if (!emailPattern.test(email.trim())) {
      setError('Vui lòng nhập email hợp lệ.')
      return
    }
    if (phone.trim().length < 6) {
      setError('Vui lòng nhập số điện thoại đã đăng ký.')
      return
    }

    setError('')
    setSubmitting(true)
    try {
      const res = await authApi.forgotPassword({ email: email.trim(), phone: phone.trim() })
      const resetCode = res.data?.resetCode || ''
      setIssuedCode(resetCode)
      setCode(resetCode)
      setStep(2)
    } catch (err) {
      setError(err.message || 'Không thể xác minh thông tin tài khoản.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResetPassword(event) {
    event.preventDefault()
    if (!code.trim()) {
      setError('Vui lòng nhập mã xác nhận.')
      return
    }
    if (newPassword.length < 6) {
      setError('Mật khẩu mới cần ít nhất 6 ký tự.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.')
      return
    }

    setError('')
    setSubmitting(true)
    try {
      const res = await authApi.resetPassword({
        email: email.trim(),
        code: code.trim(),
        newPassword,
      })
      setDoneMsg(res.message || 'Đặt lại mật khẩu thành công.')
      setStep(3)
    } catch (err) {
      setError(err.message || 'Không thể đặt lại mật khẩu.')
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
        <p className="eyebrow">Khôi phục tài khoản</p>
        <h1>Quên mật khẩu</h1>

        {step === 1 && (
          <>
            <p className="auth-lead">
              Nhập email và số điện thoại đã đăng ký để xác minh tài khoản và nhận mã đặt lại mật khẩu.
            </p>
            <form className="auth-form" onSubmit={handleRequestCode}>
              <label className="field">
                <span>Email</span>
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Số điện thoại đã đăng ký</span>
                <input
                  type="tel"
                  placeholder="VD: 0905555555"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </label>
              {error && <p className="form-error">{error}</p>}
              <button type="submit" className="btn btn-dark btn-block" disabled={submitting}>
                {submitting ? 'Đang kiểm tra...' : 'Lấy mã đặt lại mật khẩu'}
              </button>
            </form>
          </>
        )}

        {step === 2 && (
          <>
            <p className="auth-lead">
              Đã xác minh tài khoản <strong>{email}</strong>. Nhập mã xác nhận và mật khẩu mới (hiệu lực 10 phút).
            </p>
            {issuedCode && (
              <div className="form-success" style={{ maxWidth: 440, marginBottom: 14 }}>
                Mã xác nhận của bạn: <strong>{issuedCode}</strong>
              </div>
            )}
            <form className="auth-form" onSubmit={handleResetPassword}>
              <label className="field">
                <span>Mã xác nhận (6 số)</span>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Mật khẩu mới (tối thiểu 6 ký tự)</span>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Xác nhận mật khẩu mới</span>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </label>
              {error && <p className="form-error">{error}</p>}
              <button type="submit" className="btn btn-dark btn-block" disabled={submitting}>
                {submitting ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
              </button>
              <button
                type="button"
                className="btn btn-line btn-block"
                onClick={() => {
                  setStep(1)
                  setError('')
                }}
              >
                Quay lại bước trước
              </button>
            </form>
          </>
        )}

        {step === 3 && (
          <div className="auth-form">
            <div className="form-success">{doneMsg}</div>
            <Link to="/login" className="btn btn-dark btn-block">
              Đăng nhập ngay
            </Link>
          </div>
        )}

        <p className="auth-alt">
          Đã nhớ mật khẩu? <Link to="/login">Đăng nhập</Link>
        </p>
      </div>
    </section>
  )
}

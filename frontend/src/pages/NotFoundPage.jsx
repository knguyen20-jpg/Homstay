import { useEffect } from 'react'
import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  useEffect(() => {
    document.title = 'Không tìm thấy trang — Homestay Nhà Bống'
  }, [])

  return (
    <section className="container missing">
      <p className="eyebrow">404</p>
      <h1>Trang này không có trong nhà.</h1>
      <Link to="/" className="btn btn-dark">
        Về trang chủ
      </Link>
    </section>
  )
}

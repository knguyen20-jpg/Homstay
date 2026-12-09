import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { todayIsoDate } from '../utils/format.js'
import './Hero.css'

export default function Hero({
  cities = [],
  cityCount = 4,
  roomCount = 8,
  serviceCount = 5,
  isManageUser = false,
}) {
  const navigate = useNavigate()
  const today = todayIsoDate()
  const [city, setCity] = useState('')
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [guests, setGuests] = useState('')

  function handleQuickSearch(event) {
    event.preventDefault()
    const search = new URLSearchParams()
    if (city) search.set('city', city)
    if (checkIn && checkOut) {
      search.set('checkIn', checkIn)
      search.set('checkOut', checkOut)
    }
    if (guests) search.set('guests', guests)
    const qs = search.toString()
    navigate(qs ? `/rooms?${qs}` : '/rooms')
  }

  return (
    <section className="hero">
      <img
        className="hero-image"
        src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=2000&q=80"
        alt="Mặt tiền nhà ở với cửa kính lớn và ánh sáng ấm"
      />
      <div className="hero-shade" />
      <div className="container hero-copy">
        <p className="hero-kicker">Homestay tuyển chọn</p>
        <h1>Những căn nhà gỗ, đủ chậm để ở lại.</h1>
        <p className="hero-lead">
          Không gian nhỏ ở Đà Lạt, Hội An, Phú Quốc và Hà Nội. Ít phòng, vật liệu thật, và khoảng trống vừa đủ cho một kỳ nghỉ không vội.
        </p>
        <div className="hero-actions">
          <Link to={isManageUser ? '/admin' : '/rooms'} className="btn btn-dark">
            {isManageUser ? 'Vào bảng điều khiển' : 'Xem các phòng'}
          </Link>
          <a href="#gioi-thieu" className="btn btn-light">
            Về Nhà Bống
          </a>
        </div>

        {!isManageUser && (
          <form className="hero-search" onSubmit={handleQuickSearch} aria-label="Tìm phòng nhanh">
            <label className="hero-field">
              <span>Điểm đến</span>
              <select value={city} onChange={(e) => setCity(e.target.value)}>
                <option value="">Tất cả thành phố</option>
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="hero-field">
              <span>Nhận phòng</span>
              <input
                type="date"
                min={today}
                value={checkIn}
                onChange={(e) => {
                  const val = e.target.value
                  setCheckIn(val)
                  if (checkOut && val && checkOut <= val) setCheckOut('')
                }}
              />
            </label>
            <label className="hero-field">
              <span>Trả phòng</span>
              <input
                type="date"
                min={checkIn || today}
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
              />
            </label>
            <label className="hero-field">
              <span>Số khách</span>
              <select value={guests} onChange={(e) => setGuests(e.target.value)}>
                <option value="">Bất kỳ</option>
                <option value="1">Từ 1 khách</option>
                <option value="2">Từ 2 khách</option>
                <option value="3">Từ 3 khách</option>
                <option value="4">Từ 4 khách</option>
              </select>
            </label>
            <button type="submit" className="btn btn-dark hero-search-btn">
              Tìm phòng
            </button>
          </form>
        )}
      </div>
      <div className="container hero-strip" aria-label="Điểm nổi bật">
        <p><strong>{String(cityCount).padStart(2, '0')}</strong> thành phố</p>
        <p><strong>{String(roomCount).padStart(2, '0')}</strong> phòng</p>
        <p><strong>{String(serviceCount).padStart(2, '0')}</strong> dịch vụ đi kèm</p>
      </div>
    </section>
  )
}

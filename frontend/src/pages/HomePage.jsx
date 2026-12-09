import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { homestayApi } from '../api/homestayApi.js'
import { promotionApi } from '../api/promotionApi.js'
import { reviewApi } from '../api/reviewApi.js'
import { roomApi } from '../api/roomApi.js'
import { serviceApi } from '../api/serviceApi.js'
import Hero from '../components/Hero.jsx'
import HomestayCard from '../components/HomestayCard.jsx'
import Intro from '../components/Intro.jsx'
import RoomCard from '../components/RoomCard.jsx'
import { useAuth } from '../context/useAuth.js'
import { homestays as fallbackHomestays } from '../data/listings.js'
import { formatDate, formatPrice } from '../utils/format.js'
import { mapHomestayFromApi, mapRoomFromApi } from '../utils/mappers.js'
import './HomePage.css'

const BOOKING_STEPS = [
  {
    step: '01',
    title: 'Chọn phòng & dịch vụ',
    desc: 'Lọc theo thành phố, ngày trống, khoảng giá và tích chọn các dịch vụ đi kèm bạn cần.',
  },
  {
    step: '02',
    title: 'Thanh toán linh hoạt',
    desc: 'Quét mã VietQR, ví MoMo, VNPay để xác nhận ngay hoặc chọn trả tiền mặt khi nhận phòng.',
  },
  {
    step: '03',
    title: 'Nhận phòng từ 14:00',
    desc: 'Check-in nhẹ nhàng và có thể đặt thêm dịch vụ bất cứ lúc nào trong trang cá nhân.',
  },
]

export default function HomePage() {
  const { user } = useAuth()
  const isManageUser = user?.role === 'admin' || user?.role === 'staff'
  const [homestays, setHomestays] = useState(fallbackHomestays)
  const [rooms, setRooms] = useState([])
  const [services, setServices] = useState([])
  const [promotions, setPromotions] = useState([])
  const [reviews, setReviews] = useState([])
  const [copiedCode, setCopiedCode] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    document.title = 'Homestay Nhà Bống'
    let active = true

    Promise.all([
      homestayApi.list(),
      roomApi.list().catch(() => ({ data: [] })),
      serviceApi.list().catch(() => ({ data: [] })),
      promotionApi.active().catch(() => ({ data: [] })),
      reviewApi.featured().catch(() => ({ data: [] })),
    ])
      .then(([stayRes, roomRes, svcRes, promoRes, revRes]) => {
        if (!active) return
        const mappedStays = (stayRes.data || []).map(mapHomestayFromApi)
        if (mappedStays.length > 0) setHomestays(mappedStays)
        setRooms((roomRes.data || []).map(mapRoomFromApi))
        setServices(svcRes.data || [])
        setPromotions(promoRes.data || [])
        setReviews(revRes.data || [])
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const cities = useMemo(
    () => Array.from(new Set(homestays.map((h) => h.city).filter(Boolean))),
    [homestays],
  )

  const featuredRooms = useMemo(() => {
    const sorted = [...rooms].sort((a, b) => {
      if (a.status === 'available' && b.status !== 'available') return -1
      if (a.status !== 'available' && b.status === 'available') return 1
      return Number(a.price) - Number(b.price)
    })
    return sorted.slice(0, 4)
  }, [rooms])

  async function handleCopyCode(code) {
    try {
      await navigator.clipboard.writeText(code)
      setCopiedCode(code)
      setTimeout(() => setCopiedCode(''), 1800)
    } catch {
      setCopiedCode('')
    }
  }

  return (
    <>
      <Hero
        cities={cities}
        cityCount={cities.length || 4}
        roomCount={rooms.length || 8}
        serviceCount={services.length || 5}
        isManageUser={isManageUser}
      />

      <section className="featured">
        <div className="container">
          <div className="featured-head">
            <div>
              <p className="eyebrow">Nơi lưu trú</p>
              <h2>Homestay nổi bật</h2>
            </div>
            <p>
              Mỗi nơi chỉ một nhịp: đồi thông, sông Hoài, biển chiều, hoặc một gác trong phố cổ.
            </p>
          </div>
          {loading && <p className="form-note">Đang tải danh sách homestay...</p>}
          {error && <p className="form-note">Đang hiển thị dữ liệu mẫu ({error})</p>}
          <div className="featured-grid">
            {homestays.map((homestay) => (
              <HomestayCard key={homestay.id} homestay={homestay} />
            ))}
          </div>
        </div>
      </section>

      {featuredRooms.length > 0 && (
        <section className="home-band">
          <div className="container">
            <div className="featured-head">
              <div>
                <p className="eyebrow">Đặt nhanh</p>
                <h2>Phòng tiêu biểu</h2>
              </div>
              <div className="home-head-action">
                <p>Xem nhanh giá mỗi đêm, sức chứa và nhấn vào phòng để kiểm tra lịch trống.</p>
                <Link to={isManageUser ? '/admin?tab=rooms' : '/rooms'} className="btn btn-line btn-sm">
                  {isManageUser ? 'Quản lý phòng' : 'Xem tất cả phòng'}
                </Link>
              </div>
            </div>
            <div className="featured-grid">
              {featuredRooms.map((room) => (
                <RoomCard key={room.id} room={room} />
              ))}
            </div>
          </div>
        </section>
      )}

      {services.length > 0 && (
        <section className="home-band home-band-soft" id="dich-vu">
          <div className="container">
            <div className="featured-head">
              <div>
                <p className="eyebrow">Tiện ích thêm</p>
                <h2>Dịch vụ tại Homestay Nhà Bống</h2>
              </div>
              <p>
                Bạn có thể tích chọn sẵn khi đặt phòng hoặc yêu cầu bổ sung trực tiếp trong trang cá nhân suốt kỳ nghỉ.
              </p>
            </div>
            <div className="service-grid">
              {services.map((svc) => (
                <article key={svc.service_id} className="service-card">
                  <div className="service-top">
                    <h3>{svc.name}</h3>
                    <span className="service-price">
                      {formatPrice(svc.price)} / {svc.unit}
                    </span>
                  </div>
                  {svc.description && <p className="service-desc">{svc.description}</p>}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="home-band" id="uu-dai">
        <div className="container">
          {promotions.length > 0 && (
            <div className="promo-showcase">
              <div>
                <p className="eyebrow">Ưu đãi hiện hành</p>
                <h2>Mã giảm giá đang áp dụng</h2>
              </div>
              <div className="promo-list">
                {promotions.map((promo) => (
                  <div key={promo.promotion_id} className="promo-pill">
                    <div>
                      <strong>{promo.code}</strong>
                      <span>
                        Giảm {Number(promo.discount)}% · HSD {formatDate(promo.end_date)}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => handleCopyCode(promo.code)}
                    >
                      {copiedCode === promo.code ? 'Đã chép' : 'Sao chép mã'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="steps-grid">
            {BOOKING_STEPS.map((item) => (
              <article key={item.step} className="step-card">
                <span className="step-num">{item.step}</span>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {reviews.length > 0 && (
        <section className="home-band home-band-soft" id="danh-gia">
          <div className="container">
            <div className="featured-head">
              <div>
                <p className="eyebrow">Trải nghiệm thực tế</p>
                <h2>Khách đã ở nói gì</h2>
              </div>
              <div className="home-head-action">
                <p>Những chia sẻ từ khách hàng đã hoàn tất kỳ nghỉ tại Homestay Nhà Bống.</p>
                {!isManageUser && (
                  <Link to={user ? '/profile' : '/login'} className="btn btn-line btn-sm">
                    {user ? 'Đánh giá trải nghiệm của bạn' : 'Đăng nhập để viết đánh giá'}
                  </Link>
                )}
              </div>
            </div>
            <div className="home-review-grid">
              {reviews.map((rv) => (
                <article key={rv.review_id} className="home-review-card">
                  <div className="home-review-top">
                    <strong>{rv.rating}/5 ★</strong>
                    <span>{rv.homestay_name} · {rv.homestay_city}</span>
                  </div>
                  <p className="home-review-text">
                    “{rv.comment || 'Không gian sạch sẽ, ấm cúng và đúng như mô tả.'}”
                  </p>
                  <p className="home-review-author">{rv.customer_name}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <Intro />
    </>
  )
}

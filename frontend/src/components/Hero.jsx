import { Link } from 'react-router-dom'
import './Hero.css'

export default function Hero() {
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
          Bốn nơi nhỏ ở Đà Lạt, Hội An, Phú Quốc và Hà Nội. Ít phòng, vật liệu thật, và khoảng trống vừa đủ cho một kỳ nghỉ không vội.
        </p>
        <div className="hero-actions">
          <Link to="/rooms" className="btn btn-dark">
            Xem các phòng
          </Link>
          <a href="#gioi-thieu" className="btn btn-light">
            Về Mộc Stay
          </a>
        </div>
      </div>
      <div className="container hero-strip" aria-label="Điểm nổi bật">
        <p><strong>04</strong> thành phố</p>
        <p><strong>08</strong> phòng</p>
        <p><strong>Gỗ, vải lanh, ánh sáng dịu</strong></p>
      </div>
    </section>
  )
}

import './Intro.css'

export default function Intro() {
  return (
    <section className="intro" id="gioi-thieu">
      <div className="container intro-grid">
        <div className="intro-media">
          <img
            src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=80"
            alt="Phòng khách tông be với ghế bọc vải và bàn gỗ"
          />
        </div>
        <div className="intro-copy">
          <p className="eyebrow">Giới thiệu</p>
          <h2>Ở được, chứ không chỉ đẹp.</h2>
          <p>
            Homestay Nhà Bống gom những căn nhỏ do chủ nhà chăm. Chúng tôi giữ số phòng ít, mô tả đúng những gì có trong nhà, và để bạn xem rõ giá, sức chứa, tiện nghi trước khi quyết định.
          </p>
          <p>
            Không gian nghiêng về gỗ, vải thô và tường sáng. Đủ gần phố hoặc biển để đi bộ, đủ lùi vào trong để đóng cửa lại.
          </p>
          <ul>
            <li>Nhiều homestay chọn lọc, mỗi nơi một nhịp sống riêng.</li>
            <li>Phòng ghi rõ sức chứa, lịch trống và giá một đêm.</li>
            <li>Đặt phòng trực tuyến, chọn dịch vụ đi kèm và thanh toán VietQR hoặc tiền mặt linh hoạt.</li>
          </ul>
        </div>
      </div>
    </section>
  )
}

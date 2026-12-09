import { Link } from 'react-router-dom'
import { lowestPrice } from '../data/listings.js'
import { formatPrice } from '../utils/format.js'
import './HomestayCard.css'

export default function HomestayCard({ homestay }) {
  const minPrice =
    homestay.lowestPrice !== undefined ? homestay.lowestPrice : lowestPrice(homestay.id)

  return (
    <article className="stay-card">
      <Link to={`/rooms?homestay=${homestay.id}`}>
        <div className="stay-media">
          <img src={homestay.image} alt={homestay.name} />
        </div>
        <p className="stay-city">{homestay.city}</p>
        <h3>{homestay.name}</h3>
        <p className="stay-summary">{homestay.summary}</p>
        <p className="stay-price">
          {minPrice !== null && Number.isFinite(minPrice)
            ? `Từ ${formatPrice(minPrice)} / đêm`
            : 'Chưa có phòng'}
        </p>
      </Link>
    </article>
  )
}

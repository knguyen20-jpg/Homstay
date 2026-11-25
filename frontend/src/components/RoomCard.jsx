import { Link } from 'react-router-dom'
import { formatPrice } from '../utils/format.js'
import './RoomCard.css'

export default function RoomCard({ room }) {
  return (
    <article className="room-card">
      <Link to={`/rooms/${room.id}`}>
        <div className="room-media">
          <img src={room.images[0]} alt={`Phòng ${room.name} tại ${room.homestay.name}`} />
          <span>{room.type}</span>
        </div>
        <div className="room-body">
          <p className="room-place">
            {room.homestay.name} · {room.homestay.city}
          </p>
          <h3>Phòng {room.name}</h3>
          <p className="room-summary">{room.summary}</p>
          <div className="room-meta">
            <span>{room.capacity} khách</span>
            <strong>{formatPrice(room.price)} / đêm</strong>
          </div>
        </div>
      </Link>
    </article>
  )
}

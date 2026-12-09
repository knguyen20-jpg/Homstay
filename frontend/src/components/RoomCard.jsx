import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { useFavorites } from '../utils/favorites.js'
import { formatPrice } from '../utils/format.js'
import './RoomCard.css'

export default function RoomCard({ room }) {
  const { user } = useAuth()
  const isManageUser = user?.role === 'admin' || user?.role === 'staff'
  const { isFavorite, toggleFavorite } = useFavorites()
  const saved = isFavorite(room.id)

  return (
    <article className="room-card">
      <Link to={`/rooms/${room.id}`}>
        <div className="room-media">
          <img src={room.images[0]} alt={`Phòng ${room.name} tại ${room.homestay.name}`} />
          <span className="room-badge">{room.type}</span>
          {!isManageUser && (
            <button
              type="button"
              className={saved ? 'room-fav is-on' : 'room-fav'}
              aria-label={saved ? `Bỏ lưu phòng ${room.name}` : `Lưu phòng ${room.name}`}
              aria-pressed={saved}
              onClick={(event) => {
                event.preventDefault()
                event.stopPropagation()
                toggleFavorite(room.id)
              }}
            >
              {saved ? '♥' : '♡'}
            </button>
          )}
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

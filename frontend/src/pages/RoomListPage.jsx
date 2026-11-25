import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { homestayApi } from '../api/homestayApi.js'
import { roomApi } from '../api/roomApi.js'
import RoomCard from '../components/RoomCard.jsx'
import { mapHomestayFromApi, mapRoomFromApi } from '../utils/mappers.js'
import './RoomListPage.css'

export default function RoomListPage() {
  const [params] = useSearchParams()
  const stayFromUrl = params.get('homestay') || 'all'
  const [city, setCity] = useState('all')
  const [type, setType] = useState('all')
  const [homestayId, setHomestayId] = useState(stayFromUrl)
  const [seenStay, setSeenStay] = useState(stayFromUrl)

  const [searchInput, setSearchInput] = useState('')
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [guests, setGuests] = useState('')

  const [homestays, setHomestays] = useState([])
  const [roomTypes, setRoomTypes] = useState(['Standard', 'Deluxe', 'Suite'])
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  if (stayFromUrl !== seenStay) {
    setSeenStay(stayFromUrl)
    setHomestayId(stayFromUrl)
  }

  useEffect(() => {
    document.title = 'Phòng — Mộc Stay'
  }, [])

  useEffect(() => {
    let active = true
    async function loadMeta() {
      try {
        const [stayRes, typeRes] = await Promise.all([homestayApi.list(), roomApi.types()])
        if (!active) return
        setHomestays((stayRes.data || []).map(mapHomestayFromApi))
        const types = (typeRes.data || []).map((t) => t.type_name)
        if (types.length > 0) setRoomTypes(types)
      } catch {
        // Keep defaults if metadata request fails; main room fetch surfaces errors.
      }
    }
    loadMeta()
    return () => {
      active = false
    }
  }, [])

  const fetchRooms = useCallback(async () => {
    if ((checkIn && !checkOut) || (!checkIn && checkOut)) {
      setError('Vui lòng chọn cả ngày nhận phòng và ngày trả phòng để lọc phòng trống.')
      return
    }

    setLoading(true)
    setError('')
    try {
      const query = {}
      if (city !== 'all') query.city = city
      if (type !== 'all') query.type = type
      if (homestayId !== 'all') query.homestayId = homestayId
      if (searchInput.trim()) query.search = searchInput.trim()
      if (checkIn && checkOut) {
        query.checkIn = checkIn
        query.checkOut = checkOut
      }
      if (guests) query.capacity = guests

      const res = await roomApi.list(query)
      setRooms((res.data || []).map(mapRoomFromApi))
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách phòng.')
    } finally {
      setLoading(false)
    }
  }, [city, type, homestayId, searchInput, checkIn, checkOut, guests])

  useEffect(() => {
    fetchRooms()
  }, [fetchRooms])

  const cities = useMemo(() => [...new Set(homestays.map((item) => item.city))], [homestays])
  const activeHomestay =
    homestayId === 'all' ? null : homestays.find((item) => item.id === Number(homestayId))

  function resetAllFilters() {
    setCity('all')
    setType('all')
    setHomestayId('all')
    setSearchInput('')
    setCheckIn('')
    setCheckOut('')
    setGuests('')
  }

  return (
    <section className="room-list">
      <div className="container">
        <header className="page-intro">
          <p className="eyebrow">Lưu trú</p>
          <h1>Danh sách phòng</h1>
          <p>
            {activeHomestay
              ? `Đang xem phòng tại ${activeHomestay.name}, ${activeHomestay.city}.`
              : 'Chọn phòng theo thành phố, hạng phòng hoặc kiểm tra ngày còn trống.'}
          </p>
        </header>

        <div className="filters" aria-label="Bộ lọc phòng">
          <div className="filter-bar">
            <label className="field">
              <span>Tìm kiếm</span>
              <input
                type="search"
                placeholder="Tên phòng, homestay, thành phố..."
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
              />
            </label>
            <label className="field">
              <span>Nhận phòng</span>
              <input
                type="date"
                value={checkIn}
                onChange={(event) => setCheckIn(event.target.value)}
              />
            </label>
            <label className="field">
              <span>Trả phòng</span>
              <input
                type="date"
                value={checkOut}
                onChange={(event) => setCheckOut(event.target.value)}
              />
            </label>
            <label className="field">
              <span>Số khách</span>
              <input
                type="number"
                min="1"
                placeholder="Tất cả"
                value={guests}
                onChange={(event) => setGuests(event.target.value)}
              />
            </label>
            <button type="button" className="btn btn-line" onClick={resetAllFilters}>
              Đặt lại
            </button>
          </div>

          <div className="filter-row">
            <button type="button" className={city === 'all' ? 'chip is-on' : 'chip'} onClick={() => setCity('all')}>
              Mọi thành phố
            </button>
            {cities.map((item) => (
              <button
                key={item}
                type="button"
                className={city === item ? 'chip is-on' : 'chip'}
                onClick={() => {
                  setCity(item)
                  if (homestayId !== 'all' && activeHomestay?.city !== item) {
                    setHomestayId('all')
                  }
                }}
              >
                {item}
              </button>
            ))}
          </div>
          <div className="filter-row">
            <button type="button" className={type === 'all' ? 'chip is-on' : 'chip'} onClick={() => setType('all')}>
              Mọi hạng
            </button>
            {roomTypes.map((item) => (
              <button
                key={item}
                type="button"
                className={type === item ? 'chip is-on' : 'chip'}
                onClick={() => setType(item)}
              >
                {item}
              </button>
            ))}
            {activeHomestay && (
              <button type="button" className="chip is-on" onClick={() => setHomestayId('all')}>
                Bỏ lọc {activeHomestay.name}
              </button>
            )}
          </div>
        </div>

        {error && <p className="form-error">{error}</p>}

        {loading ? (
          <p className="empty">Đang tải danh sách phòng...</p>
        ) : rooms.length === 0 ? (
          <p className="empty">Không có phòng khớp bộ lọc này.</p>
        ) : (
          <div className="room-grid">
            {rooms.map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

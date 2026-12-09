import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { homestayApi } from '../api/homestayApi.js'
import { roomApi } from '../api/roomApi.js'
import RoomCard from '../components/RoomCard.jsx'
import { useAuth } from '../context/useAuth.js'
import { formatPrice, todayIsoDate } from '../utils/format.js'
import { mapHomestayFromApi, mapRoomFromApi } from '../utils/mappers.js'
import './RoomListPage.css'

const MAX_PRICE = 50000000
const PRICE_STEP = 100000

export default function RoomListPage() {
  const { user, loading: authLoading } = useAuth()
  const [params, setSearchParams] = useSearchParams()
  const queryKey = params.toString()
  const stayFromUrl = params.get('homestay') || ''
  const [seenQueryKey, setSeenQueryKey] = useState(queryKey)

  const [city, setCity] = useState(() => params.get('city') || 'all')
  const [type, setType] = useState('all')
  const [selectedHomestayIds, setSelectedHomestayIds] = useState(() =>
    stayFromUrl ? [Number(stayFromUrl)].filter(Boolean) : [],
  )
  const [selectedRoomIds, setSelectedRoomIds] = useState([])
  const [selectedAmenityIds, setSelectedAmenityIds] = useState([])

  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerQuery, setPickerQuery] = useState('')
  const pickerRef = useRef(null)

  const [checkIn, setCheckIn] = useState(() => params.get('checkIn') || '')
  const [checkOut, setCheckOut] = useState(() => params.get('checkOut') || '')
  const [guests, setGuests] = useState(() => params.get('guests') || '')
  const [minPrice, setMinPrice] = useState(0)
  const [maxPrice, setMaxPrice] = useState(MAX_PRICE)

  const [homestays, setHomestays] = useState([])
  const [allRoomsMeta, setAllRoomsMeta] = useState([])
  const [roomTypes, setRoomTypes] = useState(['Standard', 'Deluxe', 'Suite'])
  const [amenitiesList, setAmenitiesList] = useState([])
  const [rooms, setRooms] = useState([])
  const [sortBy, setSortBy] = useState('default')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const today = todayIsoDate()

  if (queryKey !== seenQueryKey) {
    setSeenQueryKey(queryKey)
    setCity(params.get('city') || 'all')
    setSelectedHomestayIds(stayFromUrl ? [Number(stayFromUrl)].filter(Boolean) : [])
    setCheckIn(params.get('checkIn') || '')
    setCheckOut(params.get('checkOut') || '')
    setGuests(params.get('guests') || '')
  }

  useEffect(() => {
    document.title = 'Phòng — Homestay Nhà Bống'
  }, [])

  useEffect(() => {
    function handleOutsideClick(event) {
      if (pickerRef.current && !pickerRef.current.contains(event.target)) {
        setPickerOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([
      homestayApi.list(),
      roomApi.types(),
      roomApi.list(),
      roomApi.amenities().catch(() => ({ data: [] })),
    ])
      .then(([stayRes, typeRes, allRoomsRes, amenityRes]) => {
        if (!active) return
        setHomestays((stayRes.data || []).map(mapHomestayFromApi))
        const types = (typeRes.data || []).map((t) => t.type_name)
        if (types.length > 0) setRoomTypes(types)
        setAllRoomsMeta((allRoomsRes.data || []).map(mapRoomFromApi))
        setAmenitiesList(amenityRes.data || [])
      })
      .catch(() => {
        // Keep defaults if metadata request fails; main room fetch surfaces errors.
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    const delay = guests || minPrice > 0 || maxPrice < MAX_PRICE ? 250 : 0

    const timer = setTimeout(async () => {
      if ((checkIn && !checkOut) || (!checkIn && checkOut)) {
        if (active) {
          setError('Vui lòng chọn cả ngày nhận phòng và ngày trả phòng để lọc phòng trống.')
          setLoading(false)
        }
        return
      }

      if (active) {
        setLoading(true)
        setError('')
      }

      try {
        const query = {}
        if (city !== 'all') query.city = city
        if (type !== 'all') query.type = type
        if (selectedHomestayIds.length > 0) query.homestayIds = selectedHomestayIds.join(',')
        if (selectedRoomIds.length > 0) query.roomIds = selectedRoomIds.join(',')
        if (selectedAmenityIds.length > 0) query.amenityIds = selectedAmenityIds.join(',')
        if (checkIn && checkOut) {
          query.checkIn = checkIn
          query.checkOut = checkOut
        }
        if (guests) query.capacity = guests
        if (minPrice > 0) query.minPrice = minPrice
        if (maxPrice < MAX_PRICE) query.maxPrice = maxPrice

        const res = await roomApi.list(query)
        if (active) {
          setRooms((res.data || []).map(mapRoomFromApi))
        }
      } catch (err) {
        if (active) setError(err.message || 'Không thể tải danh sách phòng.')
      } finally {
        if (active) setLoading(false)
      }
    }, delay)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [city, type, selectedHomestayIds, selectedRoomIds, selectedAmenityIds, checkIn, checkOut, guests, minPrice, maxPrice])

  const cities = useMemo(() => [...new Set(homestays.map((item) => item.city))], [homestays])

  const filteredPickerHomestays = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase()
    if (!q) return homestays
    return homestays.filter(
      (h) => h.name.toLowerCase().includes(q) || h.city.toLowerCase().includes(q),
    )
  }, [homestays, pickerQuery])

  const filteredPickerRooms = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase()
    const base =
      selectedHomestayIds.length > 0
        ? allRoomsMeta.filter((r) => selectedHomestayIds.includes(r.homestayId))
        : allRoomsMeta
    if (!q) return base
    return base.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.homestay.name.toLowerCase().includes(q) ||
        r.type.toLowerCase().includes(q),
    )
  }, [allRoomsMeta, selectedHomestayIds, pickerQuery])

  function toggleHomestay(id) {
    setSelectedHomestayIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  function toggleRoom(id) {
    setSelectedRoomIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  function toggleAmenity(id) {
    setSelectedAmenityIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  function resetAllFilters() {
    setCity('all')
    setType('all')
    setSelectedHomestayIds([])
    setSelectedRoomIds([])
    setSelectedAmenityIds([])
    setPickerQuery('')
    setCheckIn('')
    setCheckOut('')
    setGuests('')
    setMinPrice(0)
    setMaxPrice(MAX_PRICE)
    setSortBy('default')
    if (queryKey) setSearchParams({})
  }

  const sortedRooms = useMemo(() => {
    const list = [...rooms]
    if (sortBy === 'price_asc') return list.sort((a, b) => Number(a.price) - Number(b.price))
    if (sortBy === 'price_desc') return list.sort((a, b) => Number(b.price) - Number(a.price))
    if (sortBy === 'capacity_desc') return list.sort((a, b) => Number(b.capacity) - Number(a.capacity))
    return list
  }, [rooms, sortBy])

  const pickerSummary = (() => {
    const parts = []
    if (selectedHomestayIds.length > 0) parts.push(`${selectedHomestayIds.length} homestay`)
    if (selectedRoomIds.length > 0) parts.push(`${selectedRoomIds.length} phòng`)
    return parts.length > 0 ? `Đã chọn: ${parts.join(', ')}` : 'Tích chọn phòng / homestay...'
  })()

  const minPercent = (minPrice / MAX_PRICE) * 100
  const maxPercent = (maxPrice / MAX_PRICE) * 100

  if (!authLoading && (user?.role === 'admin' || user?.role === 'staff')) {
    return <Navigate to="/admin?tab=rooms" replace />
  }

  return (
    <section className="room-list">
      <div className="container">
        <header className="page-intro">
          <p className="eyebrow">Lưu trú</p>
          <h1>Danh sách phòng</h1>
          <p>
            Tích chọn tên phòng hoặc homestay, kéo thanh trượt khoảng giá và kiểm tra ngày còn trống.
          </p>
        </header>

        <div className="filters" aria-label="Bộ lọc phòng">
          <div className="filter-bar">
            <div className="field picker-wrap" ref={pickerRef}>
              <span>Tên phòng / Homestay</span>
              <button
                type="button"
                className="picker-trigger"
                aria-expanded={pickerOpen}
                onClick={() => setPickerOpen((open) => !open)}
              >
                <span>{pickerSummary}</span>
                <small>{pickerOpen ? '▲' : '▼'}</small>
              </button>

              {pickerOpen && (
                <div className="picker-panel">
                  <div className="picker-head">
                    <input
                      type="search"
                      placeholder="Lọc nhanh tên phòng hoặc homestay..."
                      value={pickerQuery}
                      onChange={(e) => setPickerQuery(e.target.value)}
                    />
                    {(selectedHomestayIds.length > 0 || selectedRoomIds.length > 0) && (
                      <button
                        type="button"
                        className="btn btn-line btn-sm"
                        onClick={() => {
                          setSelectedHomestayIds([])
                          setSelectedRoomIds([])
                        }}
                      >
                        Bỏ tích hết
                      </button>
                    )}
                  </div>

                  <div>
                    <p className="picker-group-label">Homestay</p>
                    <div className="picker-grid">
                      {filteredPickerHomestays.map((h) => {
                        const checked = selectedHomestayIds.includes(h.id)
                        return (
                          <label key={h.id} className={checked ? 'picker-pill is-on' : 'picker-pill'}>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleHomestay(h.id)}
                            />
                            <span>
                              {h.name} ({h.city})
                            </span>
                          </label>
                        )
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="picker-group-label">Tên phòng</p>
                    <div className="picker-grid">
                      {filteredPickerRooms.map((r) => {
                        const checked = selectedRoomIds.includes(r.id)
                        return (
                          <label key={r.id} className={checked ? 'picker-pill is-on' : 'picker-pill'}>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleRoom(r.id)}
                            />
                            <span>
                              {r.name} · {r.homestay.name}
                            </span>
                          </label>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <label className="field">
              <span>Nhận phòng</span>
              <input
                type="date"
                min={today}
                value={checkIn}
                onChange={(event) => {
                  const val = event.target.value
                  setCheckIn(val)
                  if (checkOut && val && checkOut <= val) setCheckOut('')
                }}
              />
            </label>
            <label className="field">
              <span>Trả phòng</span>
              <input
                type="date"
                min={checkIn || today}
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

          <div className="price-slider-card">
            <div className="price-slider-head">
              <span>Khoảng giá mỗi đêm</span>
              <strong>
                {formatPrice(minPrice)} – {formatPrice(maxPrice)}
              </strong>
            </div>
            <div className="dual-slider">
              <div className="dual-track">
                <div
                  className="dual-fill"
                  style={{ left: `${minPercent}%`, width: `${maxPercent - minPercent}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={MAX_PRICE}
                step={PRICE_STEP}
                value={minPrice}
                aria-label="Giá tối thiểu"
                onChange={(e) => {
                  const val = Math.min(Number(e.target.value), maxPrice - PRICE_STEP)
                  setMinPrice(Math.max(0, val))
                }}
              />
              <input
                type="range"
                min={0}
                max={MAX_PRICE}
                step={PRICE_STEP}
                value={maxPrice}
                aria-label="Giá tối đa"
                onChange={(e) => {
                  const val = Math.max(Number(e.target.value), minPrice + PRICE_STEP)
                  setMaxPrice(Math.min(MAX_PRICE, val))
                }}
              />
            </div>
            <div className="price-slider-scale">
              <span>0đ</span>
              <span>10tr</span>
              <span>25tr</span>
              <span>50.000.000đ</span>
            </div>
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
                onClick={() => setCity(item)}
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
          </div>

          {amenitiesList.length > 0 && (
            <div className="filter-row">
              {amenitiesList.map((am) => {
                const checked = selectedAmenityIds.includes(am.amenity_id)
                return (
                  <label key={am.amenity_id} className={checked ? 'picker-pill is-on' : 'picker-pill'}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAmenity(am.amenity_id)}
                    />
                    <span>{am.name}</span>
                  </label>
                )
              })}
            </div>
          )}
        </div>

        {error && <p className="form-error">{error}</p>}

        {loading ? (
          <p className="empty">Đang tải danh sách phòng...</p>
        ) : sortedRooms.length === 0 ? (
          <p className="empty">Không có phòng khớp bộ lọc này.</p>
        ) : (
          <>
            <div className="list-toolbar">
              <p>Hiển thị {sortedRooms.length} phòng phù hợp</p>
              <label className="list-sort">
                <span>Sắp xếp</span>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                  <option value="default">Mặc định</option>
                  <option value="price_asc">Giá thấp → cao</option>
                  <option value="price_desc">Giá cao → thấp</option>
                  <option value="capacity_desc">Sức chứa lớn nhất</option>
                </select>
              </label>
            </div>
            <div className="room-grid">
              {sortedRooms.map((room) => (
                <RoomCard key={room.id} room={room} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  )
}

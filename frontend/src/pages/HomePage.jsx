import { useEffect, useState } from 'react'
import { homestayApi } from '../api/homestayApi.js'
import Hero from '../components/Hero.jsx'
import HomestayCard from '../components/HomestayCard.jsx'
import Intro from '../components/Intro.jsx'
import { homestays as fallbackHomestays } from '../data/listings.js'
import { mapHomestayFromApi } from '../utils/mappers.js'
import './HomePage.css'

export default function HomePage() {
  const [homestays, setHomestays] = useState(fallbackHomestays)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    document.title = 'Mộc Stay — Homestay'
    let active = true

    async function fetchHomestays() {
      try {
        const res = await homestayApi.list()
        if (!active) return
        const mapped = (res.data || []).map(mapHomestayFromApi)
        if (mapped.length > 0) {
          setHomestays(mapped)
        }
        setError('')
      } catch (err) {
        if (!active) return
        setError(err.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    fetchHomestays()
    return () => {
      active = false
    }
  }, [])

  return (
    <>
      <Hero />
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
      <Intro />
    </>
  )
}

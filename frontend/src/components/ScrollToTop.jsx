import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

export default function ScrollToTop() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0)
      return undefined
    }

    const id = hash.slice(1)
    const scrollTarget = () => {
      const el = document.getElementById(id)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' })
        return true
      }
      return false
    }

    if (scrollTarget()) return undefined
    const timer = setTimeout(scrollTarget, 180)
    return () => clearTimeout(timer)
  }, [pathname, hash])

  return null
}

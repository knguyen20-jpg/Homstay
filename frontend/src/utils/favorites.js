import { useCallback, useSyncExternalStore } from 'react'
import { useAuth } from '../context/useAuth.js'

const EMPTY = []
let cachedKey = null
let cachedRaw = null
let cachedList = EMPTY

function keyFor(userId) {
  return `mocstay_favorites_${userId || 'guest'}`
}

function readSnapshot(userId) {
  const k = keyFor(userId)
  try {
    const raw = localStorage.getItem(k) || '[]'
    if (k === cachedKey && raw === cachedRaw) return cachedList
    const parsed = JSON.parse(raw)
    cachedKey = k
    cachedRaw = raw
    cachedList = Array.isArray(parsed) ? parsed.map(Number).filter(Boolean) : EMPTY
    return cachedList
  } catch {
    return EMPTY
  }
}

function subscribe(callback) {
  const onChange = () => callback()
  window.addEventListener('mocstay:favs', onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener('mocstay:favs', onChange)
    window.removeEventListener('storage', onChange)
  }
}

export function useFavorites() {
  const { user } = useAuth()
  const userId = user?.user_id || null

  const favoriteIds = useSyncExternalStore(subscribe, () => readSnapshot(userId))

  const toggleFavorite = useCallback(
    (roomId) => {
      const id = Number(roomId)
      if (!id) return
      const current = readSnapshot(userId)
      const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id]
      try {
        localStorage.setItem(keyFor(userId), JSON.stringify(next))
      } catch {
        // Ignore storage write errors in restricted browsing modes.
      }
      window.dispatchEvent(new Event('mocstay:favs'))
    },
    [userId],
  )

  return {
    favoriteIds,
    isFavorite: (roomId) => favoriteIds.includes(Number(roomId)),
    toggleFavorite,
  }
}

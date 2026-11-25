import axios from 'axios'

const TOKEN_STORAGE_KEY = 'mocstay_token'

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY)
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
  }
}

function resolveApiBaseUrl() {
  const raw = import.meta.env.VITE_API_URL?.trim()
  if (!raw) return '/api'
  const clean = raw.replace(/\/+$/, '')
  return clean.endsWith('/api') ? clean : `${clean}/api`
}

const axiosClient = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
})

axiosClient.interceptors.request.use((config) => {
  const token = getStoredToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status
    const message =
      error.response?.data?.message ||
      (error.code === 'ECONNABORTED'
        ? 'Kết nối tới máy chủ quá thời gian chờ.'
        : 'Không thể kết nối tới máy chủ.')

    if (status === 401 && getStoredToken()) {
      setStoredToken(null)
      window.dispatchEvent(new Event('mocstay:unauthorized'))
    }

    const normalized = new Error(message)
    normalized.status = status
    normalized.details = error.response?.data?.details
    return Promise.reject(normalized)
  },
)

export default axiosClient

import { useCallback, useEffect, useState } from 'react'
import { authApi } from '../api/authApi.js'
import { getStoredToken, setStoredToken } from '../api/axiosClient.js'
import { AuthContext } from './useAuth.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()))

  const refreshUser = useCallback(async () => {
    const token = getStoredToken()
    if (!token) {
      setUser(null)
      setLoading(false)
      return null
    }
    try {
      const res = await authApi.me()
      setUser(res.data?.user || null)
      return res.data?.user || null
    } catch {
      setStoredToken(null)
      setUser(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    const token = getStoredToken()
    if (!token) return undefined

    authApi
      .me()
      .then((res) => {
        if (active) setUser(res.data?.user || null)
      })
      .catch(() => {
        setStoredToken(null)
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    function handleUnauthorized() {
      setUser(null)
    }
    window.addEventListener('mocstay:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('mocstay:unauthorized', handleUnauthorized)
  }, [])

  const login = useCallback(async (credentials) => {
    const res = await authApi.login(credentials)
    const { token, user: loggedInUser } = res.data
    setStoredToken(token)
    setUser(loggedInUser)
    return loggedInUser
  }, [])

  const register = useCallback(async (payload) => {
    const res = await authApi.register(payload)
    const { token, user: createdUser } = res.data
    setStoredToken(token)
    setUser(createdUser)
    return createdUser
  }, [])

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await authApi.logout()
      }
    } catch {
      // Ignore network errors during logout and clear local session anyway.
    } finally {
      setStoredToken(null)
      setUser(null)
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

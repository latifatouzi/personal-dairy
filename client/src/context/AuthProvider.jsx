import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, ApiError, setUnauthorizedHandler } from '../services/api'
import { AuthContext } from './auth-context'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // 'loading' = on demande au serveur, 'ready' = on sait, 'unreachable' = le serveur ne répond pas
  const [status, setStatus] = useState('loading')
  // Vrai juste après une déconnexion voulue : on ne ramènera pas la personne sur la page qu'elle quittait
  const [loggedOut, setLoggedOut] = useState(false)

  const loadSession = useCallback(async () => {
    setStatus('loading')

    try {
      const data = await api.get('/auth/me')
      setUser(data.user)
      setStatus('ready')
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setUser(null)
        setStatus('ready')
      } else {
        setStatus('unreachable')
      }
    }
  }, [])

  // Au chargement de l'application : qui est connectée ?
  useEffect(() => {
    loadSession()
  }, [loadSession])

  // Si une page privée reçoit un 401 (session expirée), on passe en "déconnectée"
  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null))
    return () => setUnauthorizedHandler(null)
  }, [])

  const login = useCallback(async (identifier, password) => {
    const data = await api.post('/auth/login', { identifier, password })
    setLoggedOut(false)
    setUser(data.user)
  }, [])

  const register = useCallback(async (values) => {
    const data = await api.post('/auth/register', values)
    setLoggedOut(false)
    setUser(data.user)
  }, [])

  const logout = useCallback(async () => {
    // Si le serveur ne répond pas, l'erreur remonte : on ne fait pas semblant d'être déconnectée
    await api.post('/auth/logout')
    setLoggedOut(true)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, status, loggedOut, login, register, logout, retry: loadSession }),
    [user, status, loggedOut, login, register, logout, loadSession]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
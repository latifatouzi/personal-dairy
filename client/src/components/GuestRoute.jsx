import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/auth-context'
import { getRedirectTarget } from '../utils/redirect'

// Pour /login et /register : déjà connectée ? alors on file vers l'application
function GuestRoute() {
  const { user, status } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return <div className="auth-loading">Opening your diary... 🎀</div>
  }

  if (user) {
    return <Navigate to={getRedirectTarget(location.state?.from)} replace />
  }

  return <Outlet />
}

export default GuestRoute
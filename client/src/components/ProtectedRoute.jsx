import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/auth-context'
import EmptyState from './EmptyState'

function ProtectedRoute() {
  const { user, status, loggedOut, retry } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return <div className="auth-loading">Opening your diary... 🎀</div>
  }

  if (status === 'unreachable') {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <EmptyState
            emoji="🔌"
            title="Can't reach the server"
            text="Make sure the Life Archive server is running, then try again."
            actionLabel="Try again"
            onAction={retry}
          />
        </div>
      </div>
    )
  }

  if (!user) {
    // On retient la page demandée pour y revenir après la connexion
    return <Navigate to="/login" replace state={loggedOut ? null : { from: location }} />
  }

  return <Outlet />
}

export default ProtectedRoute
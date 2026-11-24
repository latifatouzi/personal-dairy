import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/auth-context'

function Login() {
  const { login } = useAuth()
  const location = useLocation()

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    if (busy) return

    const newErrors = {}
    if (!identifier.trim()) newErrors.identifier = 'Enter your username or email.'
    if (!password) newErrors.password = 'Enter your password.'

    setErrors(newErrors)
    setFormError('')
    if (Object.keys(newErrors).length > 0) return

    setBusy(true)

    try {
      await login(identifier.trim(), password)
      // Rien d'autre à faire : GuestRoute voit qu'on est connectée et nous redirige
    } catch (error) {
      setErrors(error.fields ?? {})
      setFormError(Object.keys(error.fields ?? {}).length > 0 ? '' : error.message)
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <header className="auth-header">
          <h1>Life Archive 🎀</h1>
          <p className="handwritten">welcome back, dreamer...</p>
        </header>

        <form onSubmit={handleSubmit} noValidate>
          {formError && (
            <p className="auth-error" role="alert">
              {formError}
            </p>
          )}

          <div className="field">
            <label htmlFor="identifier">Username or email</label>
            <input
              id="identifier"
              type="text"
              autoComplete="username"
              autoFocus
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
            />
            {errors.identifier && <p className="field-error">{errors.identifier}</p>}
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            {errors.password && <p className="field-error">{errors.password}</p>}
          </div>

          <button type="submit" className="btn btn-primary auth-submit" disabled={busy}>
            {busy ? 'Opening...' : 'Open my diary'}
          </button>
        </form>

        <p className="auth-switch">
          New here?{' '}
          <Link to="/register" state={location.state}>
            Create an account
          </Link>
        </p>
      </div>
    </div>
  )
}

export default Login
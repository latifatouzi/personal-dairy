import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/auth-context'

const USERNAME_REGEX = /^[a-z0-9_]{3,20}$/
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function Register() {
  const { register } = useAuth()
  const location = useLocation()

  const [form, setForm] = useState({
    displayName: '',
    username: '',
    email: '',
    password: '',
    confirm: '',
  })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const rules = [
    { ok: form.password.length >= 8, label: 'At least 8 characters' },
    {
      ok: /[A-Za-z]/.test(form.password) && /\d/.test(form.password),
      label: 'A letter and a number',
    },
  ]

  function update(field, value) {
    setForm({ ...form, [field]: value })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (busy) return

    const username = form.username.trim().toLowerCase()
    const email = form.email.trim()
    const newErrors = {}

    if (form.displayName.trim().length > 40) newErrors.displayName = 'That name is too long (40 characters maximum).'
    if (!USERNAME_REGEX.test(username)) {
      newErrors.username = '3 to 20 characters: letters, numbers and underscores only.'
    }
    if (!EMAIL_REGEX.test(email)) newErrors.email = 'Enter a valid email address.'
    if (!rules.every((rule) => rule.ok)) newErrors.password = 'Your password needs to follow the rules.'
    if (form.confirm !== form.password) newErrors.confirm = 'The two passwords do not match.'

    setErrors(newErrors)
    setFormError('')
    if (Object.keys(newErrors).length > 0) return

    setBusy(true)

    try {
      await register({
        username,
        email,
        password: form.password,
        displayName: form.displayName.trim(),
      })
      // Le serveur nous connecte directement : GuestRoute nous redirige
    } catch (error) {
      setErrors(error.fields ?? {})
      setFormError(Object.keys(error.fields ?? {}).length > 0 ? '' : error.message)
      setBusy(false)
    }
  }

  const passwordType = showPassword ? 'text' : 'password'

  return (
    <div className="auth-page">
      <div className="auth-card">
        <header className="auth-header">
          <h1>Life Archive 🎀</h1>
          <p className="handwritten">let's start your very first page...</p>
        </header>

        <form onSubmit={handleSubmit} noValidate>
          {formError && (
            <p className="auth-error" role="alert">
              {formError}
            </p>
          )}

          <div className="field">
            <label htmlFor="displayName">What should I call you?</label>
            <input
              id="displayName"
              type="text"
              maxLength={40}
              autoComplete="given-name"
              autoFocus
              value={form.displayName}
              onChange={(event) => update('displayName', event.target.value)}
            />
            {errors.displayName && <p className="field-error">{errors.displayName}</p>}
          </div>

          <div className="field">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              maxLength={20}
              autoComplete="username"
              value={form.username}
              onChange={(event) => update('username', event.target.value)}
            />
            {errors.username && <p className="field-error">{errors.username}</p>}
          </div>

          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(event) => update('email', event.target.value)}
            />
            {errors.email && <p className="field-error">{errors.email}</p>}
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type={passwordType}
              autoComplete="new-password"
              value={form.password}
              onChange={(event) => update('password', event.target.value)}
            />
            {errors.password && <p className="field-error">{errors.password}</p>}

            <ul className="password-rules">
              {rules.map((rule) => (
                <li key={rule.label} className={rule.ok ? 'ok' : ''}>
                  {rule.ok ? '✓' : '○'} {rule.label}
                </li>
              ))}
            </ul>
          </div>

          <div className="field">
            <label htmlFor="confirm">Confirm password</label>
            <input
              id="confirm"
              type={passwordType}
              autoComplete="new-password"
              value={form.confirm}
              onChange={(event) => update('confirm', event.target.value)}
            />
            {errors.confirm && <p className="field-error">{errors.confirm}</p>}
          </div>

          <button
            type="button"
            className="btn btn-link-ghost auth-toggle"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? 'Hide' : 'Show'} passwords
          </button>

          <button type="submit" className="btn btn-primary auth-submit" disabled={busy}>
            {busy ? 'Creating...' : 'Create my diary'}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account?{' '}
          <Link to="/login" state={location.state}>
            Log in
          </Link>
        </p>
      </div>
    </div>
  )
}

export default Register
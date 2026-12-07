import { useState, useRef } from 'react'
import {
  UserRound,
  Palette,
  KeyRound,
  Download,
  LogOut,
  Camera,
  Trash2,
  Eye,
  EyeOff,
  Check,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import Modal from '../components/Modal'
import { useAuth } from '../context/auth-context'
import { api, downloadFile } from '../services/api'
import { THEMES, applyTheme, saveTheme } from '../utils/theme'
import { todayISO } from '../utils/dates'

const AVATAR_MAX = 2 * 1024 * 1024 // 2 Mo, comme le serveur
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

/* ---------- Cadre commun à chaque section ---------- */
function SettingsSection({ icon: Icon, title, description, children }) {
  return (
    <section className="card settings-card">
      <div className="settings-card-head">
        <div className="stat-icon">
          <Icon size={22} />
        </div>
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </div>
      {children}
    </section>
  )
}

/* ---------- Profil ---------- */
function ProfileSection() {
  const { user, updateUser } = useAuth()
  const fileInput = useRef(null)

  const [profile, setProfile] = useState({
    displayName: user.displayName,
    username: user.username,
    email: user.email,
    bio: user.bio,
  })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  const [brokenUrl, setBrokenUrl] = useState(null)
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [avatarError, setAvatarError] = useState('')

  function update(field, value) {
    setProfile((previous) => ({ ...previous, [field]: value }))
    setSaved(false)
  }

  async function handleAvatar(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return

    // Ces contrôles ne sont qu'un confort : le serveur revérifie le VRAI type du fichier
    if (!AVATAR_TYPES.includes(file.type)) {
      setAvatarError('Only JPEG, PNG, WebP or GIF photos are accepted.')
      return
    }
    if (file.size > AVATAR_MAX) {
      setAvatarError('That photo is too big (2 MB max).')
      return
    }

    setAvatarBusy(true)
    setAvatarError('')

    try {
      const form = new FormData()
      form.append('avatar', file)
      const data = await api.post('/account/avatar', form)
      updateUser(data.user)
    } catch (error) {
      setAvatarError(error.fields?.avatar ?? error.message)
    } finally {
      setAvatarBusy(false)
    }
  }

  async function removeAvatar() {
    setAvatarBusy(true)
    setAvatarError('')

    try {
      const data = await api.delete('/account/avatar')
      updateUser(data.user)
    } catch (error) {
      setAvatarError(error.message)
    } finally {
      setAvatarBusy(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (busy) return

    setErrors({})
    setFormError('')
    setSaved(false)
    setBusy(true)

    try {
      const data = await api.put('/account/profile', profile)
      updateUser(data.user)

      // On affiche ce que le serveur a vraiment enregistré (nom en minuscules, espaces retirés...)
      setProfile({
        displayName: data.user.displayName,
        username: data.user.username,
        email: data.user.email,
        bio: data.user.bio,
      })
      setSaved(true)
    } catch (error) {
      const fields = error.fields ?? {}
      setErrors(fields)
      setFormError(Object.keys(fields).length > 0 ? '' : error.message)
    } finally {
      setBusy(false)
    }
  }

  const initial = user.displayName.trim().charAt(0).toUpperCase() || '🌸'
  const showImage = user.avatarUrl && brokenUrl !== user.avatarUrl

  return (
    <SettingsSection
      icon={UserRound}
      title="Profile"
      description="How you appear in your little corner."
    >
      <div className="avatar-row">
        <div className="avatar">
          {showImage ? (
            <img
              src={user.avatarUrl}
              alt="Your profile"
              onError={() => setBrokenUrl(user.avatarUrl)}
            />
          ) : (
            <span>{initial}</span>
          )}
        </div>

        <div className="avatar-actions">
          <button
            type="button"
            className="btn btn-secondary btn-icon"
            onClick={() => fileInput.current.click()}
            disabled={avatarBusy}
          >
            <Camera size={16} /> {avatarBusy ? 'Uploading...' : user.avatarUrl ? 'Change photo' : 'Add a photo'}
          </button>
          {user.avatarUrl && (
            <button
              type="button"
              className="btn btn-link-ghost btn-icon"
              onClick={removeAvatar}
              disabled={avatarBusy}
            >
              <Trash2 size={16} /> Remove
            </button>
          )}
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            hidden
            onChange={handleAvatar}
          />
        </div>
      </div>
      {avatarError && <p className="field-error">{avatarError}</p>}

      <form onSubmit={handleSubmit} noValidate>
        {formError && (
          <p className="auth-error" role="alert">
            {formError}
          </p>
        )}

        <div className="field-row settings-fields">
          <div className="field">
            <label htmlFor="displayName">Display name</label>
            <input
              id="displayName"
              type="text"
              maxLength={40}
              value={profile.displayName}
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
              value={profile.username}
              onChange={(event) => update('username', event.target.value)}
            />
            {errors.username && <p className="field-error">{errors.username}</p>}
          </div>
        </div>

        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={profile.email}
            onChange={(event) => update('email', event.target.value)}
          />
          {errors.email && <p className="field-error">{errors.email}</p>}
        </div>

        <div className="field">
          <label htmlFor="bio">A few words about you (optional)</label>
          <textarea
            id="bio"
            rows={2}
            maxLength={160}
            placeholder="Dreamer, tea lover, collector of little moments..."
            value={profile.bio}
            onChange={(event) => update('bio', event.target.value)}
          />
          <span className="word-count settings-count">{profile.bio.length}/160</span>
          {errors.bio && <p className="field-error">{errors.bio}</p>}
        </div>

        <div className="settings-actions">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving...' : 'Save profile'}
          </button>
          {saved && (
            <span className="saved-message handwritten">
              <Check size={18} /> saved!
            </span>
          )}
        </div>
      </form>
    </SettingsSection>
  )
}

/* ---------- Thème ---------- */
function ThemeSection() {
  const { user, updateUser } = useAuth()
  const [selected, setSelected] = useState(user.theme)
  const [error, setError] = useState('')

  async function chooseTheme(id) {
    if (id === selected) return

    const previous = selected
    setSelected(id)
    setError('')
    applyTheme(id)
    saveTheme(id)

    try {
      const data = await api.put('/account/theme', { theme: id })
      updateUser(data.user)
    } catch (err) {
      // Le serveur n'a pas enregistré : on revient à l'ancien thème
      setSelected(previous)
      applyTheme(previous)
      saveTheme(previous)
      setError(err.message)
    }
  }

  return (
    <SettingsSection
      icon={Palette}
      title="Theme"
      description="Pick the colors that feel like you. It follows you on every device."
    >
      <div className="theme-grid">
        {THEMES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={selected === item.id ? 'theme-option selected' : 'theme-option'}
            onClick={() => chooseTheme(item.id)}
            aria-pressed={selected === item.id}
          >
            <span className="theme-swatches">
              {item.colors.map((color) => (
                <span key={color} style={{ backgroundColor: color }} />
              ))}
            </span>
            <span className="theme-name">{item.name}</span>
            {selected === item.id && <Check size={16} />}
          </button>
        ))}
      </div>
      {error && <p className="field-error">{error}</p>}
    </SettingsSection>
  )
}

/* ---------- Mot de passe ---------- */
function PasswordSection() {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  const rules = [
    { ok: next.length >= 8, label: 'At least 8 characters' },
    { ok: /[A-Za-z]/.test(next) && /\d/.test(next), label: 'A letter and a number' },
    { ok: next !== '' && next !== current, label: 'Different from your current password' },
  ]

  async function handleSubmit(event) {
    event.preventDefault()
    if (busy) return

    const newErrors = {}
    if (!current) newErrors.currentPassword = 'Enter your current password.'
    if (!rules.every((rule) => rule.ok)) newErrors.newPassword = 'Your new password needs to follow the rules.'
    if (confirm !== next) newErrors.confirm = 'The two passwords do not match.'

    setErrors(newErrors)
    setFormError('')
    setDone(false)
    if (Object.keys(newErrors).length > 0) return

    setBusy(true)

    try {
      await api.put('/account/password', { currentPassword: current, newPassword: next })
      setCurrent('')
      setNext('')
      setConfirm('')
      setDone(true)
    } catch (error) {
      const fields = error.fields ?? {}
      setErrors(fields)
      setFormError(Object.keys(fields).length > 0 ? '' : error.message)
    } finally {
      setBusy(false)
    }
  }

  const inputType = show ? 'text' : 'password'

  return (
    <SettingsSection
      icon={KeyRound}
      title="Password"
      description="Keep your diary safe with a strong password."
    >
      <form onSubmit={handleSubmit} noValidate>
        {formError && (
          <p className="auth-error" role="alert">
            {formError}
          </p>
        )}

        <div className="field">
          <label htmlFor="current-password">Current password</label>
          <input
            id="current-password"
            type={inputType}
            autoComplete="current-password"
            value={current}
            onChange={(event) => setCurrent(event.target.value)}
          />
          {errors.currentPassword && <p className="field-error">{errors.currentPassword}</p>}
        </div>

        <div className="field">
          <label htmlFor="new-password">New password</label>
          <input
            id="new-password"
            type={inputType}
            autoComplete="new-password"
            value={next}
            onChange={(event) => setNext(event.target.value)}
          />
          {errors.newPassword && <p className="field-error">{errors.newPassword}</p>}

          <ul className="password-rules">
            {rules.map((rule) => (
              <li key={rule.label} className={rule.ok ? 'ok' : ''}>
                {rule.ok ? '✓' : '○'} {rule.label}
              </li>
            ))}
          </ul>
        </div>

        <div className="field">
          <label htmlFor="confirm-password">Confirm new password</label>
          <input
            id="confirm-password"
            type={inputType}
            autoComplete="new-password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
          />
          {errors.confirm && <p className="field-error">{errors.confirm}</p>}
        </div>

        <div className="settings-actions">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Updating...' : 'Update password'}
          </button>
          <button type="button" className="btn btn-link-ghost btn-icon" onClick={() => setShow(!show)}>
            {show ? <EyeOff size={16} /> : <Eye size={16} />} {show ? 'Hide' : 'Show'} passwords
          </button>
          {done && (
            <span className="saved-message handwritten">
              <Check size={18} /> password updated!
            </span>
          )}
        </div>
      </form>
    </SettingsSection>
  )
}

/* ---------- Export des données ---------- */
function DataSection() {
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  async function handleExport() {
    setBusy(true)
    setDone(false)
    setError('')

    try {
      await downloadFile('/account/export', `life-archive-export-${todayISO()}.json`)
      setDone(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <SettingsSection
      icon={Download}
      title="Your data"
      description="Download a copy of everything you wrote. It belongs to you."
    >
      <p>
        Your export includes your diary entries, moods, albums, memory captions and letters, in one
        JSON file. Photos are not included yet. Letters still sealed stay sealed.
      </p>
      <div className="settings-actions">
        <button
          type="button"
          className="btn btn-secondary btn-icon"
          onClick={handleExport}
          disabled={busy}
        >
          <Download size={16} /> {busy ? 'Preparing...' : 'Export my data'}
        </button>
        {done && (
          <span className="saved-message handwritten">
            <Check size={18} /> downloaded!
          </span>
        )}
      </div>
      {error && <p className="field-error">{error}</p>}
    </SettingsSection>
  )
}

/* ---------- Déconnexion ---------- */
function LogoutSection() {
  const { logout } = useAuth()
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function confirmLogout() {
    setBusy(true)
    setError('')

    try {
      await logout()
      // Rien d'autre : ProtectedRoute voit qu'on n'est plus connectée et nous envoie vers /login
    } catch (err) {
      setError(err.message)
      setAsking(false)
      setBusy(false)
    }
  }

  return (
    <SettingsSection
      icon={LogOut}
      title="Log out"
      description="Close your diary until next time."
    >
      <div className="settings-actions">
        <button type="button" className="btn btn-secondary btn-icon" onClick={() => setAsking(true)}>
          <LogOut size={16} /> Log out
        </button>
      </div>

      {error && <p className="settings-notice">{error}</p>}

      {asking && (
        <Modal title="Log out?" onClose={() => setAsking(false)}>
          <p>You will need your username and password to come back to your diary.</p>
          <div className="editor-actions">
            <button type="button" className="btn btn-link-ghost" onClick={() => setAsking(false)}>
              Stay
            </button>
            <button type="button" className="btn btn-primary" onClick={confirmLogout} disabled={busy}>
              {busy ? 'Logging out...' : 'Log out'}
            </button>
          </div>
        </Modal>
      )}
    </SettingsSection>
  )
}

/* ---------- Supprimer le compte ---------- */
function DeleteAccountSection() {
  const { endSession } = useAuth()
  const [asking, setAsking] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function close() {
    if (busy) return
    setAsking(false)
    setPassword('')
    setError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (busy) return

    if (!password) {
      setError('Enter your password to confirm.')
      return
    }

    setBusy(true)
    setError('')

    try {
      await api.post('/account/delete', { password })
      // Le serveur a tout supprimé et effacé le cookie : on quitte l'application
      endSession()
    } catch (err) {
      setError(err.fields?.password ?? err.message)
      setBusy(false)
    }
  }

  return (
    <SettingsSection
      icon={Trash2}
      title="Delete my account"
      description="Erase your account and everything in it, for good."
    >
      <p>
        Your entries, moods, memories, photos, letters and profile will be permanently deleted. We
        cannot bring them back. You may want to export your data first.
      </p>
      <div className="settings-actions">
        <button type="button" className="btn btn-secondary btn-icon" onClick={() => setAsking(true)}>
          <Trash2 size={16} /> Delete my account
        </button>
      </div>

      {asking && (
        <Modal title="Delete your account?" onClose={close}>
          <form onSubmit={handleSubmit} noValidate>
            <p>Everything will be erased for good. Type your password to confirm.</p>

            <div className="field">
              <label htmlFor="delete-password">Password</label>
              <input
                id="delete-password"
                type="password"
                autoComplete="current-password"
                autoFocus
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              {error && <p className="field-error">{error}</p>}
            </div>

            <div className="editor-actions">
              <button type="button" className="btn btn-link-ghost" onClick={close} disabled={busy}>
                Keep my account
              </button>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? 'Deleting...' : 'Delete everything'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </SettingsSection>
  )
}

/* ---------- La page ---------- */
function Settings() {
  return (
    <>
      <PageHeader title="Settings" subtitle="make it yours..." />

      <div className="settings-stack">
        <ProfileSection />
        <ThemeSection />
        <PasswordSection />
        <DataSection />
        <LogoutSection />
        <DeleteAccountSection />
      </div>
    </>
  )
}

export default Settings
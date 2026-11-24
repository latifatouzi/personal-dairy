import { useState, useRef } from 'react'
import { useAuth } from '../context/auth-context'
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
import { THEMES, getSavedTheme, applyTheme, saveTheme } from '../utils/theme'
import {
  sampleEntries,
  sampleMemoryBox,
  sampleAlbums,
  sampleMoodLog,
  sampleLetters,
} from '../data/sampleData'
import { todayISO } from '../utils/dates'

const AVATAR_MAX = 2 * 1024 * 1024 // 2 Mo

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
  const { user } = useAuth()
  const fileInput = useRef(null)

    const [profile, setProfile] = useState({
    displayName: user.displayName,
    username: user.username,
    email: user.email,
    bio: user.bio,
  })
  const [avatar, setAvatar] = useState(null)
  const [errors, setErrors] = useState({})
  const [saved, setSaved] = useState(false)

  function update(field, value) {
    setProfile({ ...profile, [field]: value })
    setSaved(false)
  }

  function handleAvatar(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setErrors((previous) => ({ ...previous, avatar: 'Please choose an image file.' }))
      return
    }
    if (file.size > AVATAR_MAX) {
      setErrors((previous) => ({ ...previous, avatar: 'That photo is too big (2 MB max).' }))
      return
    }

    if (avatar) URL.revokeObjectURL(avatar.url)
    setAvatar({ file, url: URL.createObjectURL(file) })
    setErrors((previous) => ({ ...previous, avatar: '' }))
    setSaved(false)
  }

  function removeAvatar() {
    if (avatar) URL.revokeObjectURL(avatar.url)
    setAvatar(null)
    setSaved(false)
  }

  function handleSubmit(event) {
    event.preventDefault()

    const name = profile.displayName.trim()
    const username = profile.username.trim().toLowerCase()
    const email = profile.email.trim()
    const newErrors = {}

    if (!name) newErrors.displayName = 'Tell me what to call you.'
    if (!/^[a-z0-9_]{3,20}$/.test(username)) {
      newErrors.username = '3 to 20 characters: letters, numbers and underscores only.'
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Enter a valid email address.'
    }

    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return

    setProfile({ ...profile, displayName: name, username, email })
    setSaved(true)
    // Phase 5 : on enverra ces données (et l'avatar) au backend
  }

  const initial = profile.displayName.trim().charAt(0).toUpperCase() || '🌸'

  return (
    <SettingsSection
      icon={UserRound}
      title="Profile"
      description="How you appear in your little corner."
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="avatar-row">
          <div className="avatar">
            {avatar ? <img src={avatar.url} alt="Your profile" /> : <span>{initial}</span>}
          </div>

          <div className="avatar-actions">
            <button
              type="button"
              className="btn btn-secondary btn-icon"
              onClick={() => fileInput.current.click()}
            >
              <Camera size={16} /> {avatar ? 'Change photo' : 'Add a photo'}
            </button>
            {avatar && (
              <button type="button" className="btn btn-link-ghost btn-icon" onClick={removeAvatar}>
                <Trash2 size={16} /> Remove
              </button>
            )}
            <input ref={fileInput} type="file" accept="image/*" hidden onChange={handleAvatar} />
          </div>
        </div>
        {errors.avatar && <p className="field-error">{errors.avatar}</p>}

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
        </div>

        <div className="settings-actions">
          <button type="submit" className="btn btn-primary">
            Save profile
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
  const [theme, setTheme] = useState(getSavedTheme)

  function chooseTheme(id) {
    setTheme(id)
    applyTheme(id)
    saveTheme(id)
  }

  return (
    <SettingsSection
      icon={Palette}
      title="Theme"
      description="Pick the colors that feel like you. It applies instantly."
    >
      <div className="theme-grid">
        {THEMES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={theme === item.id ? 'theme-option selected' : 'theme-option'}
            onClick={() => chooseTheme(item.id)}
            aria-pressed={theme === item.id}
          >
            <span className="theme-swatches">
              {item.colors.map((color) => (
                <span key={color} style={{ backgroundColor: color }} />
              ))}
            </span>
            <span className="theme-name">{item.name}</span>
            {theme === item.id && <Check size={16} />}
          </button>
        ))}
      </div>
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
  const [done, setDone] = useState(false)

  const rules = [
    { ok: next.length >= 8, label: 'At least 8 characters' },
    { ok: /[A-Za-z]/.test(next) && /\d/.test(next), label: 'A letter and a number' },
    { ok: next !== '' && next !== current, label: 'Different from your current password' },
  ]

  function handleSubmit(event) {
    event.preventDefault()

    const newErrors = {}
    if (!current) newErrors.current = 'Enter your current password.'
    if (!rules.every((rule) => rule.ok)) newErrors.next = 'Your new password needs to follow the rules.'
    if (confirm !== next) newErrors.confirm = 'The two passwords do not match.'

    setErrors(newErrors)
    setDone(false)
    if (Object.keys(newErrors).length > 0) return

    // Phase 4 : le backend vérifiera l'ancien mot de passe et enregistrera
    // le nouveau sous forme HACHÉE (bcrypt). On ne le garde jamais en clair.
    setCurrent('')
    setNext('')
    setConfirm('')
    setDone(true)
  }

  const inputType = show ? 'text' : 'password'

  return (
    <SettingsSection
      icon={KeyRound}
      title="Password"
      description="Keep your diary safe with a strong password."
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="current-password">Current password</label>
          <input
            id="current-password"
            type={inputType}
            autoComplete="current-password"
            value={current}
            onChange={(event) => setCurrent(event.target.value)}
          />
          {errors.current && <p className="field-error">{errors.current}</p>}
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
          {errors.next && <p className="field-error">{errors.next}</p>}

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
          <button type="submit" className="btn btn-primary">
            Update password
          </button>
          <button type="button" className="btn btn-link-ghost btn-icon" onClick={() => setShow(!show)}>
            {show ? <EyeOff size={16} /> : <Eye size={16} />} {show ? 'Hide' : 'Show'} passwords
          </button>
          {done && (
            <span className="saved-message handwritten">
              <Check size={18} /> password updated (demo)
            </span>
          )}
        </div>
      </form>
    </SettingsSection>
  )
}

/* ---------- Export des données ---------- */
function downloadJSON(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()

  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function DataSection() {
  const [exported, setExported] = useState(false)

  function handleExport() {
    const today = todayISO()

    const data = {
      exportedOn: today,
      entries: sampleEntries,
      memories: sampleMemoryBox.map((memory) => ({
        id: memory.id,
        caption: memory.caption,
        date: memory.date,
        tags: memory.tags,
        albumId: memory.albumId,
      })),
      albums: sampleAlbums,
      moods: sampleMoodLog,
      // Une lettre encore verrouillée garde son contenu secret, même dans l'export
      letters: sampleLetters.map((letter) => ({
        ...letter,
        body: letter.openOn > today ? null : letter.body,
      })),
    }

    downloadJSON(data, `life-archive-export-${today}.json`)
    setExported(true)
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
        <button type="button" className="btn btn-secondary btn-icon" onClick={handleExport}>
          <Download size={16} /> Export my data
        </button>
        {exported && (
          <span className="saved-message handwritten">
            <Check size={18} /> downloaded!
          </span>
        )}
      </div>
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
      </div>
    </>
  )
}

export default Settings
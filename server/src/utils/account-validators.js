import { asText } from './validators.js'
import { THEMES } from './constants.js'

const USERNAME_REGEX = /^[a-z0-9_]{3,20}$/
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const DISPLAY_NAME_MAX = 40
const BIO_MAX = 160

// Mêmes règles que l'inscription (retourne un message, ou null si le mot de passe est bon)
function passwordProblem(password) {
  if (password.length < 8) return 'Your password needs at least 8 characters.'
  if (Buffer.byteLength(password) > 72) return 'Your password is too long (72 characters maximum).'
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Your password needs a letter and a number.'
  }
  return null
}

export function validateProfile(body) {
  const data = body ?? {}
  const errors = {}

  const displayName = asText(data.displayName).trim()
  const username = asText(data.username).trim().toLowerCase()
  const email = asText(data.email).trim().toLowerCase()
  const bio = asText(data.bio).trim()

  if (!displayName) errors.displayName = 'Tell me what to call you.'
  else if (displayName.length > DISPLAY_NAME_MAX) {
    errors.displayName = `Your name is too long (${DISPLAY_NAME_MAX} characters maximum).`
  }

  if (!USERNAME_REGEX.test(username)) {
    errors.username = '3 to 20 characters: letters, numbers and underscores only.'
  }

  if (email.length > 254 || !EMAIL_REGEX.test(email)) {
    errors.email = 'Enter a valid email address.'
  }

  if (data.bio !== undefined && typeof data.bio !== 'string') {
    errors.bio = 'Your bio must be text.'
  } else if (bio.length > BIO_MAX) {
    errors.bio = `Your bio is too long (${BIO_MAX} characters maximum).`
  }

  return { errors, values: { displayName, username, email, bio } }
}

export function validateTheme(body) {
  const data = body ?? {}
  const errors = {}

  const theme = asText(data.theme)
  if (!THEMES.includes(theme)) errors.theme = 'Unknown theme.'

  return { errors, values: { theme } }
}

export function validatePasswordChange(body) {
  const data = body ?? {}
  const errors = {}

  const currentPassword = asText(data.currentPassword)
  const newPassword = asText(data.newPassword)

  if (!currentPassword) errors.currentPassword = 'Enter your current password.'

  const problem = passwordProblem(newPassword)
  if (problem) errors.newPassword = problem
  else if (newPassword === currentPassword) {
    errors.newPassword = 'Choose a password different from your current one.'
  }

  return { errors, values: { currentPassword, newPassword } }
}

export function validateDeleteAccount(body) {
  const data = body ?? {}
  const errors = {}

  const password = asText(data.password)
  if (!password) errors.password = 'Enter your password to confirm.'

  return { errors, values: { password } }
}
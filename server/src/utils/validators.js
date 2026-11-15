const USERNAME_REGEX = /^[a-z0-9_]{3,20}$/
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Un champ qui n'est pas du texte (nombre, objet, tableau...) est traité comme vide
export function asText(value) {
  return typeof value === 'string' ? value : ''
}

export function validateRegistration(body) {
  const data = body ?? {}
  const errors = {}

  const username = asText(data.username).trim().toLowerCase()
  const email = asText(data.email).trim().toLowerCase()
  const password = asText(data.password)
  const displayName = asText(data.displayName).trim()

  if (!USERNAME_REGEX.test(username)) {
    errors.username = '3 to 20 characters: letters, numbers and underscores only.'
  }

  if (email.length > 254 || !EMAIL_REGEX.test(email)) {
    errors.email = 'Enter a valid email address.'
  }

  if (password.length < 8) {
    errors.password = 'Your password needs at least 8 characters.'
  } else if (Buffer.byteLength(password) > 72) {
    // bcrypt ne lit que les 72 premiers octets : on refuse plutôt que de tronquer en silence
    errors.password = 'Your password is too long (72 characters maximum).'
  } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.password = 'Your password needs a letter and a number.'
  }

  if (displayName.length > 40) {
    errors.displayName = 'Your display name is too long (40 characters maximum).'
  }

  return {
    errors,
    values: { username, email, password, displayName: displayName || username },
  }
}

export function validateLogin(body) {
  const data = body ?? {}
  const errors = {}

  const identifier = asText(data.identifier).trim()
  const password = asText(data.password)

  if (!identifier || identifier.length > 254) errors.identifier = 'Enter your username or email.'
  if (!password) errors.password = 'Enter your password.'

  return { errors, values: { identifier, password } }
}
import { asText } from './validators.js'
import { MOODS } from './constants.js'
import { isRealDate } from './entry-validators.js'
import { todayISO } from './dates.js'

const NOTE_MAX = 140
const MIN_DATE = '2000-01-01'

// La date vient de l'adresse : /api/moods/2026-11-15. On retourne un message, ou null si tout va bien.
export function validateMoodDate(date) {
  if (!isRealDate(date)) return 'Pick a real date (YYYY-MM-DD).'
  if (date < MIN_DATE) return 'That date is too far in the past.'
  if (date > todayISO()) return 'You cannot record a mood in the future.'
  return null
}

export function validateMood(body) {
  const data = body ?? {}
  const errors = {}

  const mood = asText(data.mood)
  const note = asText(data.note).trim()

  if (!MOODS.includes(mood)) errors.mood = 'Pick one of the moods.'

  if (data.note !== undefined && typeof data.note !== 'string') {
    errors.note = 'The note must be text.'
  } else if (note.length > NOTE_MAX) {
    errors.note = `Your note is too long (${NOTE_MAX} characters at most).`
  }

  return { errors, values: { mood, note } }
}

export function validateMoodRange(query) {
  const data = query ?? {}
  const errors = {}

  const from = asText(data.from)
  const to = asText(data.to)

  if (from && !isRealDate(from)) errors.from = 'Use the format YYYY-MM-DD.'
  if (to && !isRealDate(to)) errors.to = 'Use the format YYYY-MM-DD.'

  return { errors, values: { from: from || null, to: to || null } }
}
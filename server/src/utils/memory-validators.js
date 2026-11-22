import { asText } from './validators.js'
import { isRealDate, cleanTags } from './entry-validators.js'
import { todayISO } from './dates.js'

const CAPTION_MAX = 60
const ALBUM_NAME_MAX = 30
const MIN_DATE = '2000-01-01'

// Le numéro d'album arrive en texte ("3") dans un envoi multipart, en nombre dans du JSON
function parseAlbumId(value) {
  if (value === undefined || value === null || value === '') return { id: null }

  if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) {
    return { id: value }
  }
  if (typeof value === 'string' && /^\d{1,15}$/.test(value) && Number(value) > 0) {
    return { id: Number(value) }
  }
  return { error: 'Unknown album.' }
}

export function validateMemory(body) {
  const data = body ?? {}
  const errors = {}

  const caption = asText(data.caption).trim()
  const date = asText(data.date)

  if (data.caption !== undefined && typeof data.caption !== 'string') {
    errors.caption = 'The caption must be text.'
  } else if (caption.length > CAPTION_MAX) {
    errors.caption = `Caption: ${CAPTION_MAX} characters at most.`
  }

  if (!isRealDate(date)) errors.date = 'Pick a real date (YYYY-MM-DD).'
  else if (date < MIN_DATE) errors.date = 'That date is too far in the past.'
  else if (date > todayISO()) errors.date = 'You cannot add a memory from the future.'

  // Dans un envoi multipart, les tags arrivent sous forme de texte JSON : '["sea","walk"]'
  let tagsInput = data.tags
  if (typeof tagsInput === 'string') {
    try {
      tagsInput = JSON.parse(tagsInput)
    } catch {
      errors.tags = 'Tags must be a list.'
      tagsInput = []
    }
  }
  const tags = cleanTags(tagsInput, errors)

  const album = parseAlbumId(data.albumId)
  if (album.error) errors.albumId = album.error

  return { errors, values: { caption, date, tags, albumId: album.id ?? null } }
}

export function validateAlbumName(body) {
  const data = body ?? {}
  const errors = {}

  const name = asText(data.name).trim()

  if (!name) errors.name = 'Give your album a name.'
  else if (name.length > ALBUM_NAME_MAX) errors.name = `Album name: ${ALBUM_NAME_MAX} characters at most.`

  return { errors, values: { name } }
}
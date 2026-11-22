import { asText } from './validators.js'
import { MOODS, CATEGORIES, MAX_TAGS } from './constants.js'

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/
const TITLE_MAX = 100
const CONTENT_MAX = 20000
const TAG_MAX = 30
const SEARCH_MAX = 100

// "2026-02-31" a le bon format mais n'existe pas : on le détecte
export function isRealDate(iso) {
  if (!DATE_REGEX.test(iso)) return false

  const [year, month, day] = iso.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

// Même nettoyage que le composant TagInput de React : minuscules, sans #, sans doublon
export function cleanTags(value, errors) {
  if (value === undefined) return []

  if (!Array.isArray(value)) {
    errors.tags = 'Tags must be a list.'
    return []
  }

  const clean = new Set()

  for (const item of value) {
    if (typeof item !== 'string') {
      errors.tags = 'Each tag must be text.'
      return []
    }

    const tag = item.trim().toLowerCase().replace(/^#+/, '').trim()
    if (tag === '') continue

    if (tag.length > TAG_MAX) {
      errors.tags = `A tag can have ${TAG_MAX} characters at most.`
      return []
    }
    clean.add(tag)
  }

  if (clean.size > MAX_TAGS) {
    errors.tags = `${MAX_TAGS} tags at most.`
    return []
  }

  return [...clean]
}

export function validateEntry(body) {
  const data = body ?? {}
  const errors = {}

  const title = asText(data.title).trim()
  const content = asText(data.content)
  const date = asText(data.date)
  const category = asText(data.category)
  const mood = data.mood === undefined ? null : data.mood

  if (data.isDraft !== undefined && typeof data.isDraft !== 'boolean') {
    errors.isDraft = 'isDraft must be true or false.'
  }
  const isDraft = data.isDraft === true

  if (!title) errors.title = 'Give your entry a little title.'
  else if (title.length > TITLE_MAX) errors.title = `Title: ${TITLE_MAX} characters at most.`

  if (!isRealDate(date)) errors.date = 'Pick a real date (YYYY-MM-DD).'

  if (mood !== null && !MOODS.includes(mood)) errors.mood = 'Unknown mood.'

  if (!CATEGORIES.includes(category)) errors.category = 'Unknown category.'

  if (content.length > CONTENT_MAX) {
    errors.content = `Your entry is too long (${CONTENT_MAX} characters at most).`
  } else if (!isDraft && !content.trim()) {
    errors.content = 'Write a few words before publishing.'
  }

  const tags = cleanTags(data.tags, errors)

  return { errors, values: { title, content, date, mood, category, isDraft, tags } }
}

// Filtres de la liste : ?search=...&mood=...&category=...&order=asc|desc
export function validateEntryFilters(query) {
  const data = query ?? {}
  const errors = {}

  const search = asText(data.search).trim()
  const mood = asText(data.mood)
  const category = asText(data.category)
  const order = asText(data.order) || 'desc'

  if (search.length > SEARCH_MAX) errors.search = 'Search text is too long.'
  if (mood && !MOODS.includes(mood)) errors.mood = 'Unknown mood.'
  if (category && !CATEGORIES.includes(category)) errors.category = 'Unknown category.'
  if (order !== 'asc' && order !== 'desc') errors.order = 'Order must be asc or desc.'

  return {
    errors,
    values: { search, mood: mood || null, category: category || null, order },
  }
}
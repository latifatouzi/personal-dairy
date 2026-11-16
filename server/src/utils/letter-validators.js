import { asText } from './validators.js'
import { isRealDate } from './entry-validators.js'
import { todayISO, addYears } from './dates.js'

const TITLE_MAX = 60
const BODY_MAX = 5000
const DEFAULT_TITLE = 'A letter to future me'
const MAX_YEARS_AHEAD = 50

export function validateLetter(body) {
  const data = body ?? {}
  const errors = {}
  const today = todayISO()

  const title = asText(data.title).trim() || DEFAULT_TITLE
  const text = asText(data.body)
  const openOn = asText(data.openOn)

  if (title.length > TITLE_MAX) errors.title = `Title: ${TITLE_MAX} characters at most.`

  if (!text.trim()) errors.body = 'Write a few words to your future self.'
  else if (text.length > BODY_MAX) errors.body = `Your letter is too long (${BODY_MAX} characters at most).`

  if (!isRealDate(openOn)) errors.openOn = 'Choose when this letter can be opened.'
  else if (openOn <= today) errors.openOn = 'Choose a date in the future.'
  else if (openOn > addYears(today, MAX_YEARS_AHEAD)) {
    errors.openOn = `Choose a date within the next ${MAX_YEARS_AHEAD} years.`
  }

  return { errors, values: { title, body: text.trim(), openOn } }
}
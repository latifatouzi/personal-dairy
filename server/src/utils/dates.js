import { env } from '../config/env.js'

const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: env.timeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

// "Aujourd'hui" dans le fuseau de l'application, au format "2026-11-16"
export function todayISO() {
  const parts = Object.fromEntries(
    formatter.formatToParts(new Date()).map((part) => [part.type, part.value])
  )
  return `${parts.year}-${parts.month}-${parts.day}`
}

// Même jour et même mois, N années plus tard (sert seulement à comparer des textes)
export function addYears(iso, years) {
  return `${Number(iso.slice(0, 4)) + years}${iso.slice(4)}`
}
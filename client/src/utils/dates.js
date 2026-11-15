// Transforme "2026-11-14" en vraie date, à minuit heure locale
export function parseDate(iso) {
  return new Date(`${iso}T00:00:00`)
}

export function formatLong(iso) {
  return parseDate(iso).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}
// Date d'aujourd'hui au format "2026-11-15", en heure locale
export function todayISO() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
// Fabrique "2026-11-05" à partir de l'année, du mois (0 = janvier) et du jour
export function toISO(year, monthIndex, day) {
  const month = String(monthIndex + 1).padStart(2, '0')
  const dayText = String(day).padStart(2, '0')
  return `${year}-${month}-${dayText}`
}
// Date d'il y a N jours au format "2026-11-15" (0 = aujourd'hui)
export function daysAgoISO(n) {
  const date = new Date()
  date.setDate(date.getDate() - n)
  return toISO(date.getFullYear(), date.getMonth(), date.getDate())
}
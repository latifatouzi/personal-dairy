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
// Date dans N jours (1 = demain)
export function inDaysISO(n) {
  return daysAgoISO(-n)
}

// Date dans N mois, sans déborder (31 janvier + 1 mois = 28 février, pas 3 mars)
export function inMonthsISO(n) {
  const now = new Date()
  const lastDay = new Date(now.getFullYear(), now.getMonth() + n + 1, 0).getDate()
  const target = new Date(
    now.getFullYear(),
    now.getMonth() + n,
    Math.min(now.getDate(), lastDay)
  )
  return toISO(target.getFullYear(), target.getMonth(), target.getDate())
}

// Nombre de jours entre deux dates "AAAA-MM-JJ"
export function daysUntil(targetISO, fromISO) {
  return Math.round((parseDate(targetISO) - parseDate(fromISO)) / 86400000)
}
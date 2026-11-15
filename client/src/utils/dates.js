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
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
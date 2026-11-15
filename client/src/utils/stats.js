import { daysAgoISO, daysUntil, toISO } from './dates'

// Série actuelle : nombre de jours d'affilée avec une entrée, jusqu'à aujourd'hui.
// Si tu n'as pas encore écrit aujourd'hui, la série n'est pas perdue : on compte depuis hier.
export function getCurrentStreak(dates) {
  const days = new Set(dates)
  let offset = days.has(daysAgoISO(0)) ? 0 : 1
  let streak = 0

  while (days.has(daysAgoISO(offset))) {
    streak++
    offset++
  }
  return streak
}

// Record : la plus longue suite de jours consécutifs
export function getLongestStreak(dates) {
  const sorted = [...new Set(dates)].sort()
  let longest = 0
  let current = 0

  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && daysUntil(sorted[i], sorted[i - 1]) === 1) {
      current++
    } else {
      current = 1
    }
    longest = Math.max(longest, current)
  }
  return longest
}

// Compte les éléments par clé : countBy(['a','b','a'], x => x) → { a: 2, b: 1 }
export function countBy(items, getKey) {
  const counts = {}
  for (const item of items) {
    const key = getKey(item)
    counts[key] = (counts[key] || 0) + 1
  }
  return counts
}

// Retourne la clé qui a le plus grand compte (ou null si l'objet est vide)
export function topKey(counts) {
  let best = null
  for (const key in counts) {
    if (best === null || counts[key] > counts[best]) best = key
  }
  return best
}

// Les N derniers mois, du plus ancien au plus récent : [{ key: '2026-06', label: 'Jun' }, ...]
export function lastMonths(n) {
  const now = new Date()

  return Array.from({ length: n }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (n - 1 - index), 1)
    return {
      key: toISO(date.getFullYear(), date.getMonth(), 1).slice(0, 7),
      label: date.toLocaleDateString('en-US', { month: 'short' }),
    }
  })
}
const STORAGE_KEY = 'life-archive-theme'

export const THEMES = [
  { id: 'pink', name: 'Coquette Pink', colors: ['#F6C9D5', '#FBE8EC', '#FFF9F2'] },
  { id: 'lavender', name: 'Lavender Dream', colors: ['#D4C8F2', '#EEE9FB', '#FAF8FF'] },
  { id: 'peach', name: 'Peach Cream', colors: ['#F5C6A5', '#FCEADF', '#FFFAF3'] },
  { id: 'mint', name: 'Mint Garden', colors: ['#BFE3D4', '#E6F4EE', '#F7FCF9'] },
]

export function getSavedTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (THEMES.some((theme) => theme.id === saved)) return saved
  } catch {
    // localStorage peut être bloqué (navigation privée) : on l'ignore
  }
  return 'pink'
}

export function applyTheme(id) {
  document.documentElement.setAttribute('data-theme', id)
}

export function saveTheme(id) {
  try {
    localStorage.setItem(STORAGE_KEY, id)
  } catch {
    // on ignore : le thème s'applique quand même pour cette visite
  }
}
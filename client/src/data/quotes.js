export const QUOTES = [
  'Small moments make the biggest memories.',
  'Today is a blank page. Write something kind.',
  'Be gentle with yourself, you are doing your best.',
  'Even the quiet days are worth remembering.',
  'Every little step counts, even the tiny ones.',
  'Your story matters, one page at a time.',
  'Collect moments, not things.',
  'It is okay to bloom slowly.',
]

export function getQuoteOfTheDay(date = new Date()) {
  const startOfYear = new Date(date.getFullYear(), 0, 0)
  const dayOfYear = Math.floor((date - startOfYear) / 86400000)
  return QUOTES[dayOfYear % QUOTES.length]
}
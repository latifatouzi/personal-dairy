export const MOODS = [
  { id: 'happy', label: 'Happy', emoji: '😊', color: '#FFE9A8' },
  { id: 'excited', label: 'Excited', emoji: '🤩', color: '#F8D9C5' },
  { id: 'loved', label: 'Loved', emoji: '🥰', color: '#F6C9D5' },
  { id: 'calm', label: 'Calm', emoji: '😌', color: '#CFE8E4' },
  { id: 'grateful', label: 'Grateful', emoji: '🌷', color: '#DCD2F5' },
  { id: 'sad', label: 'Sad', emoji: '😢', color: '#C9DCF2' },
  { id: 'anxious', label: 'Anxious', emoji: '😰', color: '#E3DCF0' },
  { id: 'tired', label: 'Tired', emoji: '😴', color: '#E8E2D9' },
  { id: 'angry', label: 'Angry', emoji: '😠', color: '#F4B6B6' },
]

export function getMood(id) {
  return MOODS.find((mood) => mood.id === id)
}
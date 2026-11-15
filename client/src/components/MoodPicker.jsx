import { MOODS } from '../data/moods'

function MoodPicker({ value, onChange }) {
  return (
    <div className="mood-picker">
      {MOODS.map((mood) => {
        const isSelected = value === mood.id

        return (
          <button
            key={mood.id}
            type="button"
            className={isSelected ? 'mood-option selected' : 'mood-option'}
            style={{ '--mood-color': mood.color }}
            onClick={() => onChange(mood.id)}
            aria-pressed={isSelected}
          >
            <span className="mood-emoji">{mood.emoji}</span>
            <span className="mood-label">{mood.label}</span>
          </button>
        )
      })}
    </div>
  )
}

export default MoodPicker
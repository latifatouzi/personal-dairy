import { getMood } from '../data/moods'

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

function MiniCalendar({ moodDays = {} }) {
  const today = new Date()
  const year = today.getFullYear()
  const month = today.getMonth()

  const monthName = today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  // Jour de la semaine du 1er du mois (0 = dimanche), converti pour commencer le lundi
  const firstWeekday = new Date(year, month, 1).getDay()
  const offset = (firstWeekday + 6) % 7

  const daysInMonth = new Date(year, month + 1, 0).getDate()

  // Cases vides avant le 1er, puis les jours 1, 2, 3...
  const cells = [
    ...Array(offset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  return (
    <div className="mini-calendar">
      <h3 className="mini-calendar-title">{monthName}</h3>

      <div className="mini-calendar-grid">
        {WEEKDAYS.map((letter, index) => (
          <span key={index} className="mini-calendar-weekday">
            {letter}
          </span>
        ))}

        {cells.map((day, index) => {
          if (day === null) {
            return <span key={`empty-${index}`} />
          }

          const mood = getMood(moodDays[day])
          const isToday = day === today.getDate()

          let className = 'mini-calendar-day'
          if (mood) className += ' has-entry'
          if (isToday) className += ' is-today'

          return (
            <span
              key={day}
              className={className}
              style={mood ? { '--mood-color': mood.color } : undefined}
              title={mood ? mood.label : ''}
            >
              {mood ? mood.emoji : day}
            </span>
          )
        })}
      </div>
    </div>
  )
}

export default MiniCalendar
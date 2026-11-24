import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import LoadingState from '../components/LoadingState'
import ErrorState from '../components/ErrorState'
import { getMood } from '../data/moods'
import { api } from '../services/api'
import { useAsync } from '../hooks/useAsync'
import { todayISO, toISO, formatLong } from '../utils/dates'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

// Range les entrées par date : { "2026-11-14": [entrée, ...], ... }
function groupByDate(entries) {
  const groups = {}
  for (const entry of entries) {
    if (!groups[entry.date]) {
      groups[entry.date] = []
    }
    groups[entry.date].push(entry)
  }
  return groups
}

function Calendar() {
  const today = todayISO()

  const [view, setView] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [selected, setSelected] = useState(today)

  // Toutes les entrées en une fois : changer de mois ne demande aucune nouvelle requête
  const { data, status, error, reload } = useAsync(() => api.get('/entries'), [])

  const entries = data?.entries ?? []
  const entriesByDate = groupByDate(entries)

  // ----- Calcul de la grille du mois affiché -----
  const { year, month } = view
  const monthTitle = new Date(year, month, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })
  const offset = (new Date(year, month, 1).getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const cells = [
    ...Array(offset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  const monthPrefix = toISO(year, month, 1).slice(0, 7)
  const entriesThisMonth = entries.filter((entry) => entry.date.startsWith(monthPrefix)).length

  const selectedEntries = entriesByDate[selected] || []

  // ----- Actions -----
  function changeMonth(step) {
    const next = new Date(year, month + step, 1)
    setView({ year: next.getFullYear(), month: next.getMonth() })
  }

  function goToToday() {
    const now = new Date()
    setView({ year: now.getFullYear(), month: now.getMonth() })
    setSelected(today)
  }

  let body

  if (status === 'error') {
    body = <ErrorState error={error} onRetry={reload} />
  } else if (data === null) {
    body = <LoadingState text="Flipping through the days... 📅" />
  } else {
    body = (
      <div className="calendar-layout">
        {/* ----- Le calendrier ----- */}
        <section className="card calendar-card">
          <div className="calendar-nav">
            <button
              type="button"
              className="icon-btn"
              onClick={() => changeMonth(-1)}
              aria-label="Previous month"
            >
              <ChevronLeft size={22} />
            </button>

            <div className="calendar-nav-title">
              <h2>{monthTitle}</h2>
              <p>
                {entriesThisMonth} {entriesThisMonth === 1 ? 'entry' : 'entries'} this month
              </p>
            </div>

            <button
              type="button"
              className="icon-btn"
              onClick={() => changeMonth(1)}
              aria-label="Next month"
            >
              <ChevronRight size={22} />
            </button>
          </div>

          <div className="calendar-grid">
            {WEEKDAYS.map((name) => (
              <span key={name} className="calendar-weekday">
                {name}
              </span>
            ))}

            {cells.map((day, index) => {
              if (day === null) {
                return <span key={`empty-${index}`} />
              }

              const iso = toISO(year, month, day)
              const dayEntries = entriesByDate[iso] || []
              const moodEntry = dayEntries.find((entry) => entry.mood)
              const mood = getMood(moodEntry?.mood)

              let className = 'calendar-day'
              if (dayEntries.length > 0) className += ' has-entry'
              if (iso === today) className += ' is-today'
              if (iso === selected) className += ' is-selected'

              return (
                <button
                  key={iso}
                  type="button"
                  className={className}
                  style={mood ? { '--mood-color': mood.color } : undefined}
                  onClick={() => setSelected(iso)}
                  aria-pressed={iso === selected}
                  aria-label={`${formatLong(iso)}, ${dayEntries.length} ${
                    dayEntries.length === 1 ? 'entry' : 'entries'
                  }`}
                >
                  <span className="calendar-day-number">{day}</span>
                  {mood && <span className="calendar-day-mood">{mood.emoji}</span>}
                  {dayEntries.length > 1 && (
                    <span className="calendar-day-count">{dayEntries.length}</span>
                  )}
                </button>
              )
            })}
          </div>

          <button type="button" className="btn btn-secondary today-btn" onClick={goToToday}>
            Back to today
          </button>
        </section>

        {/* ----- Le jour sélectionné ----- */}
        <aside className="card day-panel">
          <p className="day-panel-label">Selected day</p>
          <h2>{formatLong(selected)}</h2>

          {selectedEntries.length > 0 ? (
            <ul className="day-entries">
              {selectedEntries.map((entry) => {
                const mood = getMood(entry.mood)
                return (
                  <li key={entry.id} className="day-entry">
                    <div className="day-entry-top">
                      <h3>
                        <Link to={`/diary/${entry.id}`} className="plain-link">
                          {entry.title}
                        </Link>
                      </h3>
                      {entry.isDraft && <span className="badge badge-draft">Draft</span>}
                    </div>
                    <p>{entry.excerpt}</p>
                    {mood && (
                      <span className="badge" style={{ backgroundColor: mood.color }}>
                        {mood.emoji} {mood.label}
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          ) : (
            <EmptyState
              emoji="🌸"
              title="A blank page"
              text="Nothing written for this day yet."
            />
          )}

          <Link
            to={`/diary/new?date=${selected}`}
            className="btn btn-primary btn-link day-panel-btn"
          >
            <Plus size={18} /> Write an entry for this day
          </Link>
        </aside>
      </div>
    )
  }

  return (
    <>
      <PageHeader title="My Calendar" subtitle="every day tells a story..." />
      {body}
    </>
  )
}

export default Calendar
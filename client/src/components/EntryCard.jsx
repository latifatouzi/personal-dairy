import { Link } from 'react-router-dom'
import { Camera } from 'lucide-react'
import { getMood } from '../data/moods'
import { parseDate } from '../utils/dates'

function EntryCard({ entry }) {
  const mood = getMood(entry.mood)
  const date = parseDate(entry.date)

  const day = date.getDate()
  const month = date.toLocaleDateString('en-US', { month: 'short' })
  const weekday = date.toLocaleDateString('en-US', { weekday: 'short' })

  return (
    <Link
      to={`/diary/${entry.id}`}
      className="entry-link"
      aria-label={`Read entry: ${entry.title}`}
    >
      <article className="card entry-card">
        <div className="entry-date">
          <span className="entry-date-month">{month}</span>
          <span className="entry-date-day">{day}</span>
          <span className="entry-date-weekday">{weekday}</span>
        </div>

        <div className="entry-body">
          <div className="entry-top">
            <h3>{entry.title}</h3>
            {entry.isDraft && <span className="badge badge-draft">Draft</span>}
          </div>

          <p className="entry-excerpt">{entry.excerpt}</p>

          <div className="entry-meta">
            {mood && (
              <span className="badge" style={{ backgroundColor: mood.color }}>
                {mood.emoji} {mood.label}
              </span>
            )}
            <span className="badge badge-category">{entry.category}</span>
            {entry.hasPhoto && <Camera size={16} aria-label="Has photos" />}
          </div>

          {entry.tags.length > 0 && (
            <div className="entry-tags">
              {entry.tags.map((tag) => (
                <span key={tag}>#{tag}</span>
              ))}
            </div>
          )}
        </div>
      </article>
    </Link>
  )
}

export default EntryCard
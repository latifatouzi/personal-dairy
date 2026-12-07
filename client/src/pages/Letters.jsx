import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import LoadingState from '../components/LoadingState'
import ErrorState from '../components/ErrorState'
import LetterFormModal from '../components/LetterFormModal'
import LetterReaderModal from '../components/LetterReaderModal'
import { api } from '../services/api'
import { useAsync } from '../hooks/useAsync'
import { todayISO, formatLong, daysUntil } from '../utils/dates'

const TABS = [
  { id: 'all', label: '✨ All' },
  { id: 'locked', label: '🔒 Locked' },
  { id: 'ready', label: '💌 Ready to open' },
  { id: 'opened', label: '📭 Opened' },
]

const STATUS_RANK = { ready: 0, locked: 1, opened: 2 }
const STATUS_ICON = { locked: '🔒', ready: '💌', opened: '📭' }

function Letters() {
  const today = todayISO()

  const [tab, setTab] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [readingId, setReadingId] = useState(null)
  const [notice, setNotice] = useState('')

  const { data, status, error, reload } = useAsync(() => api.get('/letters'), [])

  const letters = data?.letters ?? []

  const visibleLetters = letters
    .filter((letter) => tab === 'all' || letter.status === tab)
    .sort(
      (a, b) =>
        STATUS_RANK[a.status] - STATUS_RANK[b.status] || a.openOn.localeCompare(b.openOn)
    )

  const reading = letters.find((letter) => letter.id === readingId)

  function countOf(tabId) {
    if (tabId === 'all') return letters.length
    return letters.filter((letter) => letter.status === tabId).length
  }

  async function deleteLetter(letter) {
    if (!window.confirm('Delete this letter? This cannot be undone.')) return

    setNotice('')

    try {
      await api.delete(`/letters/${letter.id}`)
      if (readingId === letter.id) setReadingId(null)
      reload()
    } catch (err) {
      setNotice(err.message)
    }
  }

  let list
  if (status === 'error') {
    list = <ErrorState error={error} onRetry={reload} />
  } else if (data === null) {
    list = <LoadingState />
  } else if (letters.length === 0) {
    list = (
      <EmptyState
        emoji="💌"
        title="No letters yet"
        text="Write a little note to your future self and seal it until the day you choose."
        actionLabel="Write a letter"
        onAction={() => setShowForm(true)}
      />
    )
  } else if (visibleLetters.length === 0) {
    list = (
      <EmptyState
        emoji="📪"
        title="Nothing here"
        text="No letter in this category right now."
      />
    )
  } else {
    list = (
      <div className={status === 'loading' ? 'letter-list is-refreshing' : 'letter-list'}>
        {visibleLetters.map((letter) => {
          const days = daysUntil(letter.openOn, today)

          return (
            <article key={letter.id} className={`card letter-card ${letter.status}`}>
              <div className="letter-icon" aria-hidden="true">
                {STATUS_ICON[letter.status]}
              </div>

              <div className="letter-info">
                <h3>{letter.title}</h3>
                <p className="letter-meta">Written on {formatLong(letter.writtenOn)}</p>

                {letter.status === 'locked' && (
                  <>
                    <p className="letter-meta">
                      🔒 Opens on <strong>{formatLong(letter.openOn)}</strong> (in {days}{' '}
                      {days === 1 ? 'day' : 'days'})
                    </p>
                    <p className="handwritten letter-note">patience, sweet future me...</p>
                  </>
                )}

                {letter.status === 'ready' && (
                  <p className="handwritten letter-note">a letter is waiting for you!</p>
                )}

                {letter.status === 'opened' && (
                  <p className="letter-meta">Opened on {formatLong(letter.openedAt)}</p>
                )}
              </div>

              <div className="letter-actions">
                {letter.status === 'ready' && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setReadingId(letter.id)}
                  >
                    Open it
                  </button>
                )}
                {letter.status === 'opened' && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setReadingId(letter.id)}
                  >
                    Read again
                  </button>
                )}
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => deleteLetter(letter)}
                  aria-label={`Delete letter: ${letter.title}`}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </article>
          )
        })}
      </div>
    )
  }

  return (
    <>
      <div className="diary-top">
        <PageHeader title="Letters to Future Me" subtitle="a little note for later..." />
        <button type="button" className="btn btn-primary btn-icon" onClick={() => setShowForm(true)}>
          <Plus size={18} /> Write a letter
        </button>
      </div>

      <section className="album-bar">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={tab === item.id ? 'album-tab active' : 'album-tab'}
            onClick={() => setTab(item.id)}
          >
            {item.label}
            {data !== null && ` (${countOf(item.id)})`}
          </button>
        ))}
      </section>

      {notice && <p className="settings-notice">{notice}</p>}

      {list}

      {showForm && (
        <LetterFormModal
          onCreated={() => {
            setShowForm(false)
            reload()
          }}
          onClose={() => setShowForm(false)}
        />
      )}

      {reading && reading.status !== 'locked' && (
        <LetterReaderModal
          key={reading.id}
          letter={reading}
          onClose={() => setReadingId(null)}
          onOpened={reload}
        />
      )}
    </>
  )
}

export default Letters
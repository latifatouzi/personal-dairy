import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import Modal from '../components/Modal'
import LetterFormModal from '../components/LetterFormModal'
import { sampleLetters } from '../data/sampleData'
import { todayISO, formatLong, daysUntil } from '../utils/dates'

const TABS = [
  { id: 'all', label: '✨ All' },
  { id: 'locked', label: '🔒 Locked' },
  { id: 'ready', label: '💌 Ready to open' },
  { id: 'opened', label: '📭 Opened' },
]

const STATUS_RANK = { ready: 0, locked: 1, opened: 2 }
const STATUS_ICON = { locked: '🔒', ready: '💌', opened: '📭' }

// Une lettre est verrouillée tant que sa date d'ouverture n'est pas arrivée
function getStatus(letter, today) {
  if (letter.openOn > today) return 'locked'
  return letter.openedAt ? 'opened' : 'ready'
}

function Letters() {
  const today = todayISO()

  const [letters, setLetters] = useState(sampleLetters)
  const [tab, setTab] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [readingId, setReadingId] = useState(null)

  // ----- Valeurs calculées -----
  const withStatus = letters.map((letter) => ({
    ...letter,
    status: getStatus(letter, today),
  }))

  const visibleLetters = withStatus
    .filter((letter) => tab === 'all' || letter.status === tab)
    .sort(
      (a, b) =>
        STATUS_RANK[a.status] - STATUS_RANK[b.status] || a.openOn.localeCompare(b.openOn)
    )

  const reading = withStatus.find((letter) => letter.id === readingId)

  function countOf(tabId) {
    if (tabId === 'all') return withStatus.length
    return withStatus.filter((letter) => letter.status === tabId).length
  }

  // ----- Actions -----
  function addLetter(letter) {
    setLetters([letter, ...letters])
    setShowForm(false)
  }

  function openLetter(id) {
    setLetters(
      letters.map((letter) => (letter.id === id ? { ...letter, openedAt: today } : letter))
    )
  }

  function deleteLetter(letter) {
    if (!window.confirm('Delete this letter? This cannot be undone.')) return

    setLetters(letters.filter((item) => item.id !== letter.id))
    if (readingId === letter.id) setReadingId(null)
  }

  // ----- Contenu de la liste -----
  let list
  if (letters.length === 0) {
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
      <div className="letter-list">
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
            {item.label} ({countOf(item.id)})
          </button>
        ))}
      </section>

      {list}

      {/* ----- Écrire une lettre ----- */}
      {showForm && <LetterFormModal onSave={addLetter} onClose={() => setShowForm(false)} />}

      {/* ----- Lire une lettre (jamais pour une lettre verrouillée) ----- */}
      {reading && reading.status !== 'locked' && (
        <Modal title={reading.title} onClose={() => setReadingId(null)}>
          {reading.openedAt ? (
            <>
              <p className="letter-meta">
                Written on {formatLong(reading.writtenOn)} · Opened on{' '}
                {formatLong(reading.openedAt)}
              </p>
              <div className="letter-read">{reading.body}</div>
            </>
          ) : (
            <div className="letter-seal">
              <div className="seal" aria-hidden="true">
                💌
              </div>
              <p className="handwritten">
                This letter has been waiting since {formatLong(reading.writtenOn)}.
              </p>
              <button type="button" className="btn btn-primary" onClick={() => openLetter(reading.id)}>
                Break the seal
              </button>
            </div>
          )}
        </Modal>
      )}
    </>
  )
}

export default Letters
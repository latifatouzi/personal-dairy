import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Flame } from 'lucide-react'
import MoodPicker from '../components/MoodPicker'
import Polaroid from '../components/Polaroid'
import EmptyState from '../components/EmptyState'
import MiniCalendar from '../components/MiniCalendar'
import LoadingState from '../components/LoadingState'
import ErrorState from '../components/ErrorState'
import { useAuth } from '../context/auth-context'
import { getMood } from '../data/moods'
import { getQuoteOfTheDay } from '../data/quotes'
import { api } from '../services/api'
import { useAsync } from '../hooks/useAsync'
import { todayISO, formatLong } from '../utils/dates'
import { getCurrentStreak } from '../utils/stats'

const TILTS = [-3, 2, -2]

function getGreeting(hour) {
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

/* ---------- Humeur du jour : un clic = enregistré ---------- */
function TodayMoodCard({ today, initial, onSaved }) {
  const [selected, setSelected] = useState(initial ? initial.mood : null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function choose(moodId) {
    if (busy || moodId === selected) return

    const previous = selected
    setSelected(moodId)
    setBusy(true)
    setError('')

    try {
      // On garde la note déjà écrite dans le Mood Tracker, on ne l'efface pas
      await api.put(`/moods/${today}`, { mood: moodId, note: initial ? initial.note : '' })
      onSaved()
    } catch (err) {
      setSelected(previous)
      setError(Object.values(err.fields ?? {})[0] ?? err.message)
    } finally {
      setBusy(false)
    }
  }

  const selectedMood = getMood(selected)

  return (
    <section className="card">
      <div className="section-header">
        <h2>How do you feel today?</h2>
      </div>

      <MoodPicker value={selected} onChange={choose} />

      {error && <p className="field-error">{error}</p>}

      {selectedMood && (
        <p className="mood-result handwritten">
          Today you feel {selectedMood.label.toLowerCase()} {selectedMood.emoji}
          {busy && ' (saving...)'}
        </p>
      )}
    </section>
  )
}

/* ---------- Le Dashboard ---------- */
function Dashboard() {
  const { user } = useAuth()

  const now = new Date()
  const today = todayISO()
  const monthStart = `${today.slice(0, 7)}-01`

  const dateText = now.toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const { data, status, error, reload } = useAsync(async () => {
    const [entriesData, moodsData, memoriesData] = await Promise.all([
      api.get('/entries'),
      api.get('/moods', { from: monthStart, to: today }),
      api.get('/memories'),
    ])

    return {
      entries: entriesData.entries,
      moods: moodsData.moods,
      memories: memoriesData.memories,
    }
  }, [monthStart, today])

  let body

  if (status === 'error') {
    body = <ErrorState error={error} onRetry={reload} />
  } else if (data === null) {
    body = <LoadingState text="Tidying your little corner... 🌸" />
  } else {
    // Les brouillons ne comptent pas pour la série d'écriture
    const published = data.entries.filter((entry) => !entry.isDraft)
    const streak = getCurrentStreak(published.map((entry) => entry.date))
    const wroteToday = published.some((entry) => entry.date === today)

    const todayMood = data.moods.find((item) => item.date === today)

    // Pour le mini-calendrier : { 14: 'tired', 13: 'happy', ... }
    const moodDays = {}
    for (const item of data.moods) {
      moodDays[Number(item.date.slice(8, 10))] = item.mood
    }

    const recentMemories = data.memories.slice(0, 3)

    body = (
      <div className="dashboard-grid">
        {/* ----- Colonne principale ----- */}
        <div className="dashboard-column">
          <section className="card quote-card">
            <p className="quote-label">Quote of the day</p>
            <p className="quote-text">“{getQuoteOfTheDay(now)}”</p>
          </section>

          <TodayMoodCard key={today} today={today} initial={todayMood} onSaved={reload} />

          <section className="card">
            <div className="section-header">
              <h2>Recent memories</h2>
              <Link to="/memories" className="section-link">
                See all →
              </Link>
            </div>

            {recentMemories.length > 0 ? (
              <div className="memories-row">
                {recentMemories.map((memory, index) => (
                  <Polaroid
                    key={memory.id}
                    image={memory.imageUrl}
                    caption={memory.caption}
                    date={formatLong(memory.date)}
                    tilt={TILTS[index % TILTS.length]}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                emoji="📸"
                title="No memories yet"
                text="Add your first photo to start your memory box."
              />
            )}
          </section>
        </div>

        {/* ----- Colonne latérale ----- */}
        <div className="dashboard-column">
          <section className="card streak-card">
            <Flame size={28} />
            <span className="streak-number">{streak}</span>
            <p>day writing streak</p>
            <p className="handwritten">
              {wroteToday ? 'you wrote today, well done!' : 'write today to keep it going'}
            </p>
          </section>

          <section className="card">
            <MiniCalendar moodDays={moodDays} />
            <p style={{ textAlign: 'center', margin: '16px 0 0' }}>
              <Link to="/calendar" className="section-link">
                Open calendar →
              </Link>
            </p>
          </section>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* ----- Bienvenue : ne dépend d'aucune donnée, elle s'affiche tout de suite ----- */}
      <section className="hero">
        <div>
          <p className="hero-date">{dateText}</p>
          <h1>
            {getGreeting(now.getHours())}, {user.displayName}!
          </h1>
          <p className="handwritten hero-subtitle">what will you remember today?</p>
          <Link to="/diary/new" className="btn btn-primary btn-link">
            ✏️ Write today's entry
          </Link>
        </div>

        <div className="hero-art" aria-hidden="true">
          <svg className="hero-bow" width="120" height="80" viewBox="0 0 120 80">
            <path
              d="M60 40 C30 5 5 20 12 40 C5 60 30 75 60 40Z"
              fill="#F6C9D5"
              stroke="#725765"
              strokeWidth="2"
            />
            <path
              d="M60 40 C90 5 115 20 108 40 C115 60 90 75 60 40Z"
              fill="#F6C9D5"
              stroke="#725765"
              strokeWidth="2"
            />
            <circle cx="60" cy="40" r="9" fill="#F8D9C5" stroke="#725765" strokeWidth="2" />
          </svg>
          <span className="sticker sticker-1">⭐</span>
          <span className="sticker sticker-2">🌷</span>
          <span className="sticker sticker-3">💗</span>
        </div>
      </section>

      {body}
    </>
  )
}

export default Dashboard
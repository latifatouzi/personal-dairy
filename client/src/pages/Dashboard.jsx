import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Flame } from 'lucide-react'
import MoodPicker from '../components/MoodPicker'
import Polaroid from '../components/Polaroid'
import EmptyState from '../components/EmptyState'
import MiniCalendar from '../components/MiniCalendar'
import { getMood } from '../data/moods'
import { getQuoteOfTheDay } from '../data/quotes'
import { sampleMoodDays, sampleMemories, sampleStreak } from '../data/sampleData'

// Temporaire : plus tard, le nom viendra de l'utilisateur connecté
const USER_NAME = 'Tisa'

function getGreeting(hour) {
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function Dashboard() {
  const [todayMood, setTodayMood] = useState(null)

  const now = new Date()
  const dateText = now.toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const selectedMood = getMood(todayMood)
  const memories = sampleMemories

  return (
    <>
      {/* ----- Bienvenue ----- */}
      <section className="hero">
        <div>
          <p className="hero-date">{dateText}</p>
          <h1>
            {getGreeting(now.getHours())}, {USER_NAME}!
          </h1>
          <p className="handwritten hero-subtitle">what will you remember today?</p>
          <Link to="/diary" className="btn btn-primary btn-link">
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

      <div className="dashboard-grid">
        {/* ----- Colonne principale ----- */}
        <div className="dashboard-column">
          <section className="card quote-card">
            <p className="quote-label">Quote of the day</p>
            <p className="quote-text">“{getQuoteOfTheDay(now)}”</p>
          </section>

          <section className="card">
            <div className="section-header">
              <h2>How do you feel today?</h2>
            </div>
            <MoodPicker value={todayMood} onChange={setTodayMood} />
            {selectedMood && (
              <p className="mood-result handwritten">
                Today you feel {selectedMood.label.toLowerCase()} {selectedMood.emoji}
              </p>
            )}
          </section>

          <section className="card">
            <div className="section-header">
              <h2>Recent memories</h2>
              <Link to="/memories" className="section-link">
                See all →
              </Link>
            </div>

            {memories.length > 0 ? (
              <div className="memories-row">
                {memories.map((memory) => (
                  <Polaroid
                    key={memory.id}
                    caption={memory.caption}
                    date={memory.date}
                    tilt={memory.tilt}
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
            <span className="streak-number">{sampleStreak}</span>
            <p>day writing streak</p>
            <p className="handwritten">keep going, you're doing great!</p>
          </section>

          <section className="card">
            <MiniCalendar moodDays={sampleMoodDays} />
            <p style={{ textAlign: 'center', margin: '16px 0 0' }}>
              <Link to="/calendar" className="section-link">
                Open calendar →
              </Link>
            </p>
          </section>
        </div>
      </div>
    </>
  )
}

export default Dashboard
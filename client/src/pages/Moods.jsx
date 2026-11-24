import { useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import { Check } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import MoodPicker from '../components/MoodPicker'
import MiniCalendar from '../components/MiniCalendar'
import EmptyState from '../components/EmptyState'
import LoadingState from '../components/LoadingState'
import ErrorState from '../components/ErrorState'
import { MOODS, getMood } from '../data/moods'
import { api } from '../services/api'
import { useAsync } from '../hooks/useAsync'
import { todayISO, daysAgoISO, parseDate } from '../utils/dates'

const NOTE_MAX = 140

/* ---------- Le formulaire de l'humeur du jour ---------- */
function TodayMoodForm({ today, initial, onSaved }) {
  const [selected, setSelected] = useState(initial ? initial.mood : null)
  const [note, setNote] = useState(initial ? initial.note : '')
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function saveMood() {
    if (!selected || busy) return

    setBusy(true)
    setError('')

    try {
      await api.put(`/moods/${today}`, { mood: selected, note: note.trim() })
      setSaved(true)
      setBusy(false)
      onSaved()
    } catch (err) {
      // Le serveur renvoie les erreurs par champ : on affiche la première, sinon le message général
      setError(Object.values(err.fields ?? {})[0] ?? err.message)
      setBusy(false)
    }
  }

  return (
    <section className="card" style={{ marginBottom: '24px' }}>
      <div className="section-header">
        <h2>Today's mood</h2>
      </div>

      <MoodPicker
        value={selected}
        onChange={(moodId) => {
          setSelected(moodId)
          setSaved(false)
        }}
      />

      <div className="mood-note">
        <label htmlFor="mood-note">A little note (optional)</label>
        <textarea
          id="mood-note"
          rows={2}
          maxLength={NOTE_MAX}
          placeholder="What made today feel this way?"
          value={note}
          onChange={(event) => {
            setNote(event.target.value)
            setSaved(false)
          }}
        />
        <span className="word-count">
          {note.length}/{NOTE_MAX}
        </span>
      </div>

      {error && <p className="field-error">{error}</p>}

      <div className="mood-actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={saveMood}
          disabled={!selected || busy}
        >
          {busy ? 'Saving...' : "Save today's mood"}
        </button>
        {saved && (
          <span className="saved-message handwritten">
            <Check size={18} /> saved!
          </span>
        )}
      </div>
    </section>
  )
}

/* ---------- Tout le reste de la page, calculé à partir des humeurs du serveur ---------- */
function MoodsContent({ log, today, thirtyAgo, onSaved }) {
  const todayEntry = log.find((entry) => entry.date === today)

  const last30 = log.filter((entry) => entry.date >= thirtyAgo)

  const chartData = MOODS.map((mood) => ({
    name: `${mood.emoji} ${mood.label}`,
    count: last30.filter((entry) => entry.mood === mood.id).length,
    color: mood.color,
  }))

  const topMood = chartData.reduce(
    (best, item) => (item.count > best.count ? item : best),
    chartData[0]
  )

  // Pour le mini-calendrier : { 14: 'tired', 13: 'happy', ... } (mois en cours)
  const monthPrefix = today.slice(0, 7)
  const moodDays = {}
  for (const entry of log) {
    if (entry.date.startsWith(monthPrefix)) {
      moodDays[Number(entry.date.slice(8, 10))] = entry.mood
    }
  }

  // Les 7 derniers jours, du plus ancien au plus récent
  const lastWeek = Array.from({ length: 7 }, (_, index) => {
    const iso = daysAgoISO(6 - index)
    return { iso, entry: log.find((item) => item.date === iso) }
  })

  return (
    <>
      <TodayMoodForm key={today} today={today} initial={todayEntry} onSaved={onSaved} />

      <div className="dashboard-grid">
        <div className="dashboard-column">
          <section className="card">
            <div className="section-header">
              <h2>Last 7 days</h2>
            </div>
            <div className="week-strip">
              {lastWeek.map(({ iso, entry }) => {
                const mood = getMood(entry?.mood)
                return (
                  <div key={iso} className="week-day">
                    <span className="week-day-name">
                      {parseDate(iso).toLocaleDateString('en-US', { weekday: 'short' })}
                    </span>
                    <span
                      className="week-day-mood"
                      style={mood ? { backgroundColor: mood.color } : undefined}
                      title={mood ? mood.label : 'No mood recorded'}
                    >
                      {mood ? mood.emoji : '·'}
                    </span>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="card">
            <div className="section-header">
              <h2>Your moods, last 30 days</h2>
            </div>

            {last30.length === 0 ? (
              <EmptyState
                emoji="📊"
                title="Nothing to show yet"
                text="Record your mood for a few days and your chart will bloom here."
              />
            ) : (
              <>
                <p className="mood-summary">
                  Most frequent: <strong>{topMood.name}</strong> ({topMood.count}{' '}
                  {topMood.count === 1 ? 'day' : 'days'})
                </p>

                <div className="chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={chartData}
                      layout="vertical"
                      margin={{ top: 5, right: 20, bottom: 5, left: 10 }}
                    >
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        tick={{ fill: '#725765', fontSize: 12 }}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={110}
                        tick={{ fill: '#725765', fontSize: 13 }}
                      />
                      <Tooltip
                        cursor={{ fill: 'rgba(246, 201, 213, 0.25)' }}
                        formatter={(value) => [`${value} day(s)`, 'Recorded']}
                      />
                      <Bar dataKey="count" radius={[0, 8, 8, 0]}>
                        {chartData.map((item) => (
                          <Cell
                            key={item.name}
                            fill={item.color}
                            stroke="#725765"
                            strokeWidth={1}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </section>
        </div>

        <div className="dashboard-column">
          <section className="card">
            <MiniCalendar moodDays={moodDays} />
          </section>
        </div>
      </div>
    </>
  )
}

/* ---------- La page : charge les humeurs puis affiche le bon état ---------- */
function Moods() {
  const today = todayISO()
  const thirtyAgo = daysAgoISO(29)

  // On charge le plus large des deux : les 30 derniers jours, ou depuis le 1er du mois si c'est plus ancien
  const monthStart = `${today.slice(0, 7)}-01`
  const from = monthStart < thirtyAgo ? monthStart : thirtyAgo

  const { data, status, error, reload } = useAsync(
    () => api.get('/moods', { from, to: today }),
    [from, today]
  )

  let body
  if (status === 'error') {
    body = <ErrorState error={error} onRetry={reload} />
  } else if (data === null) {
    body = <LoadingState />
  } else {
    body = <MoodsContent log={data.moods} today={today} thirtyAgo={thirtyAgo} onSaved={reload} />
  }

  return (
    <>
      <PageHeader title="Mood Tracker" subtitle="how are you feeling today?" />
      {body}
    </>
  )
}

export default Moods
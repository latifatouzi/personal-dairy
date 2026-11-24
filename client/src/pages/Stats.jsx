import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'
import { BookHeart, Images, Flame, Trophy, Smile, CalendarDays } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import LoadingState from '../components/LoadingState'
import ErrorState from '../components/ErrorState'
import { MOODS, getMood } from '../data/moods'
import { api } from '../services/api'
import { useAsync } from '../hooks/useAsync'
import { todayISO, parseDate } from '../utils/dates'
import {
  getCurrentStreak,
  getLongestStreak,
  countBy,
  topKey,
  lastMonths,
} from '../utils/stats'

function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="card stat-card">
      <div className="stat-icon">
        <Icon size={22} />
      </div>
      <div>
        <p className="stat-label">{label}</p>
        <p className="stat-value">{value}</p>
        {hint && <p className="stat-hint">{hint}</p>}
      </div>
    </div>
  )
}

function StatsContent({ entries, memories, moods, today }) {
  // Les brouillons ne comptent pas dans les statistiques
  const published = entries.filter((entry) => !entry.isDraft)
  const drafts = entries.length - published.length
  const entryDates = published.map((entry) => entry.date)

  // ----- Série d'écriture -----
  const currentStreak = getCurrentStreak(entryDates)
  const longestStreak = getLongestStreak(entryDates)
  const wroteToday = entryDates.includes(today)

  // ----- Humeurs (celles du Mood Tracker) -----
  const moodCounts = countBy(moods, (item) => item.mood)
  const topMood = getMood(topKey(moodCounts))

  const moodData = MOODS.map((mood) => ({
    name: `${mood.emoji} ${mood.label}`,
    count: moodCounts[mood.id] || 0,
    color: mood.color,
  })).filter((item) => item.count > 0)

  // ----- Activité par mois -----
  const monthCounts = countBy(published, (entry) => entry.date.slice(0, 7))
  const busiestKey = topKey(monthCounts)
  const busiestLabel = busiestKey
    ? parseDate(`${busiestKey}-01`).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      })
    : '—'

  const monthlyData = lastMonths(6).map((month) => ({
    label: month.label,
    count: monthCounts[month.key] || 0,
  }))

  const hasData = published.length > 0 || memories.length > 0 || moods.length > 0

  if (!hasData) {
    return (
      <EmptyState
        emoji="📊"
        title="Nothing to count yet"
        text="Write your first entry, record a mood or add a memory and your numbers will appear here."
      />
    )
  }

  return (
    <>
      <section className="stats-grid">
        <StatCard
          icon={BookHeart}
          label="Diary entries"
          value={published.length}
          hint={drafts > 0 ? `+ ${drafts} ${drafts === 1 ? 'draft' : 'drafts'}` : undefined}
        />
        <StatCard icon={Images} label="Memories" value={memories.length} />
        <StatCard
          icon={Flame}
          label="Current streak"
          value={`${currentStreak} ${currentStreak === 1 ? 'day' : 'days'}`}
          hint={wroteToday ? 'You wrote today!' : 'Write today to keep it going'}
        />
        <StatCard
          icon={Trophy}
          label="Longest streak"
          value={`${longestStreak} ${longestStreak === 1 ? 'day' : 'days'}`}
        />
        <StatCard
          icon={Smile}
          label="Most frequent mood"
          value={topMood ? `${topMood.emoji} ${topMood.label}` : '—'}
          hint={topMood ? `${moodCounts[topMood.id]} times` : undefined}
        />
        <StatCard
          icon={CalendarDays}
          label="Most active month"
          value={busiestLabel}
          hint={busiestKey ? `${monthCounts[busiestKey]} entries` : undefined}
        />
      </section>

      <div className="stats-charts">
        <section className="card chart-card">
          <div className="section-header">
            <h2>Mood distribution</h2>
          </div>

          {moodData.length === 0 ? (
            <EmptyState
              emoji="🌈"
              title="No moods yet"
              text="Record your mood in the Mood Tracker to see this chart."
            />
          ) : (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={moodData}
                    dataKey="count"
                    nameKey="name"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                  >
                    {moodData.map((item) => (
                      <Cell key={item.name} fill={item.color} stroke="#725765" strokeWidth={1} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`${value} day(s)`, 'Recorded']} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="card chart-card">
          <div className="section-header">
            <h2>Writing activity</h2>
            <span className="chart-sub">last 6 months</span>
          </div>

          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 10, right: 10, bottom: 5, left: -15 }}>
                <XAxis dataKey="label" tick={{ fill: '#725765', fontSize: 13 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#725765', fontSize: 12 }} />
                <Tooltip
                  cursor={{ fill: 'rgba(246, 201, 213, 0.25)' }}
                  formatter={(value) => [`${value} entries`, 'Written']}
                />
                <Bar
                  dataKey="count"
                  fill="#F6C9D5"
                  stroke="#725765"
                  strokeWidth={1}
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </>
  )
}

function Stats() {
  const today = todayISO()

  const { data, status, error, reload } = useAsync(async () => {
    const [entriesData, memoriesData, moodsData] = await Promise.all([
      api.get('/entries'),
      api.get('/memories'),
      api.get('/moods'),
    ])

    return {
      entries: entriesData.entries,
      memories: memoriesData.memories,
      moods: moodsData.moods,
    }
  }, [])

  let body

  if (status === 'error') {
    body = <ErrorState error={error} onRetry={reload} />
  } else if (data === null) {
    body = <LoadingState text="Counting your little moments... ✨" />
  } else {
    body = (
      <StatsContent
        entries={data.entries}
        memories={data.memories}
        moods={data.moods}
        today={today}
      />
    )
  }

  return (
    <>
      <PageHeader title="My Life in Numbers" subtitle="look how far you've come..." />
      {body}
    </>
  )
}

export default Stats
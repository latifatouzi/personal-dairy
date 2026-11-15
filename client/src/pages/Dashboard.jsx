import { useState } from 'react'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import MoodPicker from '../components/MoodPicker'
import Polaroid from '../components/Polaroid'
import { getMood } from '../data/moods'

function Dashboard() {
  const [mood, setMood] = useState(null)
  const selectedMood = getMood(mood)

  return (
    <>
      <PageHeader title="My Little Corner" subtitle="welcome to your cozy space..." />

      <div className="card" style={{ marginBottom: '24px' }}>
        <h2>How do you feel today?</h2>
        <MoodPicker value={mood} onChange={setMood} />
        <p style={{ marginTop: '16px' }}>
          {selectedMood
            ? `Today you feel ${selectedMood.label.toLowerCase()} ${selectedMood.emoji}`
            : 'Pick a mood to see it here.'}
        </p>
      </div>

      <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', marginBottom: '24px' }}>
        <div style={{ width: '180px' }}>
          <Polaroid caption="Sunny walk" date="12 Nov 2026" tilt={-3} />
        </div>
        <div style={{ width: '180px' }}>
          <Polaroid caption="Coffee date" date="9 Nov 2026" tilt={2} />
        </div>
      </div>

      <EmptyState
        emoji="📖"
        title="No entries yet"
        text="Your diary is waiting for its very first page."
        actionLabel="Write today's entry"
        onAction={() => alert('The editor is coming soon!')}
      />
    </>
  )
}

export default Dashboard
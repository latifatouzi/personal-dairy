import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Plus, ArrowDownUp } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import EntryCard from '../components/EntryCard'
import EmptyState from '../components/EmptyState'
import { MOODS } from '../data/moods'
import { CATEGORIES } from '../data/categories'
import { sampleEntries } from '../data/sampleData'

function Diary() {
  const [search, setSearch] = useState('')
  const [moodFilter, setMoodFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [newestFirst, setNewestFirst] = useState(true)

  const query = search.trim().toLowerCase()

  const visibleEntries = sampleEntries
    .filter((entry) => {
      const matchesSearch =
        query === '' ||
        entry.title.toLowerCase().includes(query) ||
        entry.excerpt.toLowerCase().includes(query) ||
        entry.tags.some((tag) => tag.toLowerCase().includes(query))

      const matchesMood = moodFilter === 'all' || entry.mood === moodFilter
      const matchesCategory =
        categoryFilter === 'all' || entry.category === categoryFilter

      return matchesSearch && matchesMood && matchesCategory
    })
    .sort((a, b) =>
      newestFirst ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)
    )

  const hasFilters = query !== '' || moodFilter !== 'all' || categoryFilter !== 'all'

  function clearFilters() {
    setSearch('')
    setMoodFilter('all')
    setCategoryFilter('all')
  }

  let content

  if (sampleEntries.length === 0) {
    content = (
      <EmptyState
        emoji="📖"
        title="Your diary is empty"
        text="Every story starts with a first page. Write your very first entry!"
      />
    )
  } else if (visibleEntries.length === 0) {
    content = (
      <EmptyState
        emoji="🔍"
        title="Nothing found"
        text="No entry matches your search. Try different words or clear the filters."
        actionLabel="Clear filters"
        onAction={clearFilters}
      />
    )
  } else {
    content = (
      <div className="entry-list">
        {visibleEntries.map((entry) => (
          <EntryCard key={entry.id} entry={entry} />
        ))}
      </div>
    )
  }

  return (
    <>
      <div className="diary-top">
        <PageHeader title="My Diary" subtitle="dear diary, today..." />
        <Link to="/diary/new" className="btn btn-primary btn-link">
          <Plus size={18} /> New entry
        </Link>
      </div>

      <section className="card filters">
        <div className="search-box">
          <Search size={18} />
          <input
            type="search"
            placeholder="Search your memories..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select value={moodFilter} onChange={(event) => setMoodFilter(event.target.value)}>
          <option value="all">All moods</option>
          {MOODS.map((mood) => (
            <option key={mood.id} value={mood.id}>
              {mood.emoji} {mood.label}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
        >
          <option value="all">All categories</option>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="btn btn-secondary sort-btn"
          onClick={() => setNewestFirst(!newestFirst)}
        >
          <ArrowDownUp size={16} /> {newestFirst ? 'Newest first' : 'Oldest first'}
        </button>
      </section>

      <p className="result-count">
        {visibleEntries.length} {visibleEntries.length === 1 ? 'entry' : 'entries'}
        {hasFilters && ' found'}
      </p>

      {content}
    </>
  )
}

export default Diary
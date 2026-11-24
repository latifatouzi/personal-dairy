import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Plus, ArrowDownUp } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import EntryCard from '../components/EntryCard'
import EmptyState from '../components/EmptyState'
import LoadingState from '../components/LoadingState'
import ErrorState from '../components/ErrorState'
import { MOODS } from '../data/moods'
import { CATEGORIES } from '../data/categories'
import { api } from '../services/api'
import { useAsync } from '../hooks/useAsync'
import { useDebounce } from '../hooks/useDebounce'

function Diary() {
  const [search, setSearch] = useState('')
  const [moodFilter, setMoodFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [newestFirst, setNewestFirst] = useState(true)

  // Ce qu'on envoie vraiment au serveur ('' = pas de filtre)
  const debouncedSearch = useDebounce(search.trim())
  const mood = moodFilter === 'all' ? '' : moodFilter
  const category = categoryFilter === 'all' ? '' : categoryFilter

  const { data, status, error, reload } = useAsync(
    () =>
      api.get('/entries', {
        search: debouncedSearch,
        mood,
        category,
        order: newestFirst ? 'desc' : 'asc',
      }),
    [debouncedSearch, mood, category, newestFirst]
  )

  const entries = data?.entries ?? []
  const hasFilters = debouncedSearch !== '' || mood !== '' || category !== ''

  function clearFilters() {
    setSearch('')
    setMoodFilter('all')
    setCategoryFilter('all')
  }

  let content

  if (status === 'error') {
    content = <ErrorState error={error} onRetry={reload} />
  } else if (data === null) {
    content = <LoadingState />
  } else if (entries.length === 0 && !hasFilters) {
    content = (
      <EmptyState
        emoji="📖"
        title="Your diary is empty"
        text="Every story starts with a first page. Write your very first entry!"
        actionLabel="Write my first entry"
        onAction={() => window.location.assign('/diary/new')}
      />
    )
  } else if (entries.length === 0) {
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
      <div className={status === 'loading' ? 'entry-list is-refreshing' : 'entry-list'}>
        {entries.map((entry) => (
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
            maxLength={100}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select value={moodFilter} onChange={(event) => setMoodFilter(event.target.value)}>
          <option value="all">All moods</option>
          {MOODS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.emoji} {item.label}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
        >
          <option value="all">All categories</option>
          {CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {item}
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

      {data !== null && (
        <p className="result-count">
          {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
          {hasFilters && ' found'}
        </p>
      )}

      {content}
    </>
  )
}

export default Diary
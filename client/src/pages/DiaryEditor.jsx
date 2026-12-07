import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Save, Send } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import LoadingState from '../components/LoadingState'
import ErrorState from '../components/ErrorState'
import MoodPicker from '../components/MoodPicker'
import TagInput from '../components/TagInput'
import { CATEGORIES } from '../data/categories'
import { api } from '../services/api'
import { useAsync } from '../hooks/useAsync'
import { todayISO } from '../utils/dates'

function EntryForm({ entry }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const isEditing = entry !== null
  const wasPublished = isEditing && !entry.isDraft
  const backTo = isEditing ? `/diary/${entry.id}` : '/diary'

  const dateParam = searchParams.get('date')
  const dateFromUrl = /^\d{4}-\d{2}-\d{2}$/.test(dateParam || '') ? dateParam : todayISO()

  const initialContent = entry ? entry.content : ''

  const [title, setTitle] = useState(entry ? entry.title : '')
  const [date, setDate] = useState(entry ? entry.date : dateFromUrl)
  const [mood, setMood] = useState(entry ? entry.mood : null)
  const [category, setCategory] = useState(entry ? entry.category : CATEGORIES[0])
  const [tags, setTags] = useState(entry ? entry.tags : [])
  const [content, setContent] = useState(initialContent)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const trimmed = content.trim()
  const wordCount = trimmed === '' ? 0 : trimmed.split(/\s+/).length

  const isDirty = isEditing
    ? title !== entry.title ||
      date !== entry.date ||
      mood !== entry.mood ||
      category !== entry.category ||
      content !== initialContent ||
      tags.join(',') !== entry.tags.join(',')
    : Boolean(title || trimmed || tags.length > 0)

  function validate(isDraft) {
    const newErrors = {}

    if (!title.trim()) newErrors.title = 'Give your entry a little title.'
    if (!date) newErrors.date = 'Pick a date.'
    if (!isDraft && !trimmed) newErrors.content = 'Write a few words before publishing.'

    setErrors(newErrors)
    setFormError('')
    return Object.keys(newErrors).length === 0
  }

  async function save(isDraft) {
    if (busy || !validate(isDraft)) return

    setBusy(true)

    const payload = { title: title.trim(), date, mood, category, tags, content, isDraft }

    try {
      const data = isEditing
        ? await api.put(`/entries/${entry.id}`, payload)
        : await api.post('/entries', payload)

      navigate(`/diary/${data.entry.id}`, { replace: true })
    } catch (error) {
      const fields = error.fields ?? {}
      setErrors(fields)
      setFormError(
        Object.keys(fields).length > 0 ? 'Please check the highlighted fields.' : error.message
      )
      setBusy(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    save(false)
  }

  function handleCancel() {
    if (isDirty && !window.confirm('Leave without saving? Your changes will be lost.')) {
      return
    }
    navigate(backTo)
  }

  return (
    <>
      <PageHeader
        title={isEditing ? 'Edit Entry' : 'New Entry'}
        subtitle={isEditing ? 'a little touch-up...' : 'a fresh page, just for you...'}
      />

      <form className="notebook" onSubmit={handleSubmit} noValidate>
        <div className="notebook-body">
          {formError && (
            <p className="auth-error" role="alert">
              {formError}
            </p>
          )}

          <div className="field">
            <label htmlFor="title">Title</label>
            <input
              id="title"
              type="text"
              className="title-input"
              placeholder="Today I..."
              maxLength={100}
              value={title}
              aria-invalid={errors.title ? 'true' : 'false'}
              onChange={(event) => setTitle(event.target.value)}
            />
            {errors.title && <p className="field-error">{errors.title}</p>}
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="date">Date</label>
              <input
                id="date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
              {errors.date && <p className="field-error">{errors.date}</p>}
            </div>

            <div className="field">
              <label htmlFor="category">Category</label>
              <select
                id="category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                {CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              {errors.category && <p className="field-error">{errors.category}</p>}
            </div>
          </div>

          <div className="field">
            <label>How are you feeling?</label>
            <MoodPicker value={mood} onChange={setMood} />
            {errors.mood && <p className="field-error">{errors.mood}</p>}
          </div>

          <div className="field">
            <label htmlFor="content">Dear diary...</label>
            <textarea
              id="content"
              className="paper"
              placeholder="Write freely, nobody is reading but you..."
              value={content}
              aria-invalid={errors.content ? 'true' : 'false'}
              onChange={(event) => setContent(event.target.value)}
            />
            <div className="field-footer">
              {errors.content ? <p className="field-error">{errors.content}</p> : <span />}
              <span className="word-count">
                {wordCount} {wordCount === 1 ? 'word' : 'words'}
              </span>
            </div>
          </div>

          <div className="field">
            <label>Tags</label>
            <TagInput tags={tags} onChange={setTags} />
            {errors.tags && <p className="field-error">{errors.tags}</p>}
          </div>

          <div className="editor-actions">
            <button type="button" className="btn btn-link-ghost" onClick={handleCancel} disabled={busy}>
              Cancel
            </button>

            {!wasPublished && (
              <button
                type="button"
                className="btn btn-secondary btn-icon"
                onClick={() => save(true)}
                disabled={busy}
              >
                <Save size={16} /> {busy ? 'Saving...' : 'Save draft'}
              </button>
            )}

            <button type="submit" className="btn btn-primary btn-icon" disabled={busy}>
              <Send size={16} /> {busy ? 'Saving...' : wasPublished ? 'Save changes' : 'Publish'}
            </button>
          </div>
        </div>
      </form>
    </>
  )
}

function DiaryEditor() {
  const { id } = useParams()
  const navigate = useNavigate()

  const { data, status, error, reload } = useAsync(
    () => (id ? api.get(`/entries/${encodeURIComponent(id)}`) : Promise.resolve(null)),
    [id]
  )

  if (status === 'error') {
    if (error.status === 404) {
      return (
        <EmptyState
          emoji="🔍"
          title="Entry not found"
          text="This entry may have been deleted, or the link is not right."
          actionLabel="Back to my diary"
          onAction={() => navigate('/diary')}
        />
      )
    }
    return <ErrorState error={error} onRetry={reload} />
  }

  if (status === 'loading' && data === null) return <LoadingState />

  return <EntryForm key={id ?? 'new'} entry={data ? data.entry : null} />
}

export default DiaryEditor
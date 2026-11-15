import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Save, Send } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import MoodPicker from '../components/MoodPicker'
import TagInput from '../components/TagInput'
import PhotoUploader from '../components/PhotoUploader'
import { CATEGORIES } from '../data/categories'
import { sampleEntries } from '../data/sampleData'
import { todayISO } from '../utils/dates'

/* ---------- Le formulaire (création si entry = null, sinon modification) ---------- */
function EntryForm({ entry }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const isEditing = entry !== null
  const wasPublished = isEditing && !entry.isDraft
  const backTo = isEditing ? `/diary/${entry.id}` : '/diary'

  // Date proposée à la création : celle de l'adresse (?date=...) si elle est valide
  const dateParam = searchParams.get('date')
  const dateFromUrl = /^\d{4}-\d{2}-\d{2}$/.test(dateParam || '') ? dateParam : todayISO()

  const initialContent = entry ? (entry.content ?? entry.excerpt) : ''

  const [title, setTitle] = useState(entry ? entry.title : '')
  const [date, setDate] = useState(entry ? entry.date : dateFromUrl)
  const [mood, setMood] = useState(entry ? entry.mood : null)
  const [category, setCategory] = useState(entry ? entry.category : CATEGORIES[0])
  const [tags, setTags] = useState(entry ? entry.tags : [])
  const [content, setContent] = useState(initialContent)
  const [photos, setPhotos] = useState([])
  const [errors, setErrors] = useState({})

  const trimmed = content.trim()
  const wordCount = trimmed === '' ? 0 : trimmed.split(/\s+/).length

  // Y a-t-il quelque chose à perdre si on quitte la page ?
  const isDirty = isEditing
    ? title !== entry.title ||
      date !== entry.date ||
      mood !== entry.mood ||
      category !== entry.category ||
      content !== initialContent ||
      tags.join(',') !== entry.tags.join(',') ||
      photos.length > 0
    : Boolean(title || trimmed || tags.length > 0 || photos.length > 0)

  function validate(isDraft) {
    const newErrors = {}

    if (!title.trim()) newErrors.title = 'Give your entry a little title.'
    if (!date) newErrors.date = 'Pick a date.'
    if (!isDraft && !trimmed) newErrors.content = 'Write a few words before publishing.'

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  function save(isDraft) {
    if (!validate(isDraft)) return

    const payload = {
      id: isEditing ? entry.id : undefined,
      title: title.trim(),
      date,
      mood,
      category,
      tags,
      content,
      photoCount: photos.length,
      isDraft,
    }

    // Temporaire : en Phase 5, cet objet sera envoyé au backend.
    console.log(isEditing ? 'Entry ready to update:' : 'Entry ready to save:', payload)
    navigate(backTo)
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
            </div>
          </div>

          <div className="field">
            <label>How are you feeling?</label>
            <MoodPicker value={mood} onChange={setMood} />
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
          </div>

          <div className="field">
            <label>Photos</label>
            {isEditing && entry.hasPhoto && (
              <p className="memory-pick-hint">
                This entry already has photos. Managing them comes with the backend.
              </p>
            )}
            <PhotoUploader photos={photos} onChange={setPhotos} />
          </div>

          <div className="editor-actions">
            <button type="button" className="btn btn-link-ghost" onClick={handleCancel}>
              Cancel
            </button>

            {!wasPublished && (
              <button type="button" className="btn btn-secondary btn-icon" onClick={() => save(true)}>
                <Save size={16} /> Save draft
              </button>
            )}

            <button type="submit" className="btn btn-primary btn-icon">
              <Send size={16} /> {wasPublished ? 'Save changes' : 'Publish'}
            </button>
          </div>
        </div>
      </form>
    </>
  )
}

/* ---------- La page : retrouve l'entrée à modifier (s'il y en a une) ---------- */
function DiaryEditor() {
  const { id } = useParams()
  const navigate = useNavigate()

  if (!id) {
    return <EntryForm entry={null} />
  }

  const entry = sampleEntries.find((item) => item.id === Number(id))

  if (!entry) {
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

  return <EntryForm key={entry.id} entry={entry} />
}

export default DiaryEditor
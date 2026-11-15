import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Save, Send } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import MoodPicker from '../components/MoodPicker'
import TagInput from '../components/TagInput'
import PhotoUploader from '../components/PhotoUploader'
import { CATEGORIES } from '../data/categories'
import { todayISO } from '../utils/dates'

function DiaryEditor() {
  const navigate = useNavigate()
    const [searchParams] = useSearchParams()
  const dateParam = searchParams.get('date')
  const initialDate = /^\d{4}-\d{2}-\d{2}$/.test(dateParam || '')
    ? dateParam
    : todayISO()

  const [title, setTitle] = useState('')
  const [date, setDate] = useState(initialDate)
  const [mood, setMood] = useState(null)
  const [category, setCategory] = useState(CATEGORIES[0])
  const [tags, setTags] = useState([])
  const [content, setContent] = useState('')
  const [photos, setPhotos] = useState([])
  const [errors, setErrors] = useState({})

  const trimmed = content.trim()
  const wordCount = trimmed === '' ? 0 : trimmed.split(/\s+/).length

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

    const entry = {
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
    console.log('Entry ready to save:', entry)
    navigate('/diary')
  }

  function handleSubmit(event) {
    event.preventDefault()
    save(false)
  }

  function handleCancel() {
    const hasContent = title || trimmed || tags.length > 0 || photos.length > 0
    if (hasContent && !window.confirm('Leave without saving? Your words will be lost.')) {
      return
    }
    navigate('/diary')
  }

  return (
    <>
      <PageHeader title="New Entry" subtitle="a fresh page, just for you..." />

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
              {errors.content ? (
                <p className="field-error">{errors.content}</p>
              ) : (
                <span />
              )}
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
            <PhotoUploader photos={photos} onChange={setPhotos} />
          </div>

          <div className="editor-actions">
            <button type="button" className="btn btn-link-ghost" onClick={handleCancel}>
              Cancel
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => save(true)}>
              <Save size={16} /> Save draft
            </button>
            <button type="submit" className="btn btn-primary">
              <Send size={16} /> Publish
            </button>
          </div>
        </div>
      </form>
    </>
  )
}

export default DiaryEditor
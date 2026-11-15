import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Pencil, Trash2, Camera } from 'lucide-react'
import EmptyState from '../components/EmptyState'
import Modal from '../components/Modal'
import { getMood } from '../data/moods'
import { sampleEntries } from '../data/sampleData'
import { formatLong } from '../utils/dates'

function DiaryEntryView() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const entry = sampleEntries.find((item) => item.id === Number(id))

  if (!entry) {
    return (
      <EmptyState
        emoji="🔍"
        title="Entry not found"
        text="This page may have been deleted, or the link is not right."
        actionLabel="Back to my diary"
        onAction={() => navigate('/diary')}
      />
    )
  }

  const mood = getMood(entry.mood)
  const text = entry.content ?? entry.excerpt

  function handleDelete() {
    // Phase 5 : on enverra ici une requête de suppression au backend
    console.log('Entry to delete:', entry.id)
    setConfirmingDelete(false)
    navigate('/diary')
  }

  return (
    <>
      <Link to="/diary" className="back-link">
        <ArrowLeft size={16} /> Back to my diary
      </Link>

      <article className="card entry-view">
        <p className="entry-view-date">{formatLong(entry.date)}</p>

        <div className="entry-view-title">
          <h1>{entry.title}</h1>
          {entry.isDraft && <span className="badge badge-draft">Draft</span>}
        </div>

        <div className="entry-meta">
          {mood && (
            <span className="badge" style={{ backgroundColor: mood.color }}>
              {mood.emoji} {mood.label}
            </span>
          )}
          <span className="badge badge-category">{entry.category}</span>
        </div>

        <div className="entry-content">{text}</div>

        {entry.hasPhoto && (
          <p className="entry-photo-note">
            <Camera size={16} /> This entry has photos. They will appear here once the app is
            connected to the backend.
          </p>
        )}

        {entry.tags.length > 0 && (
          <div className="entry-tags">
            {entry.tags.map((tag) => (
              <span key={tag}>#{tag}</span>
            ))}
          </div>
        )}

        <div className="editor-actions">
          <button
            type="button"
            className="btn btn-secondary btn-icon"
            onClick={() => setConfirmingDelete(true)}
          >
            <Trash2 size={16} /> Delete
          </button>
          <Link to={`/diary/${entry.id}/edit`} className="btn btn-primary btn-link btn-icon">
            <Pencil size={16} /> Edit
          </Link>
        </div>
      </article>

      {confirmingDelete && (
        <Modal title="Delete this entry?" onClose={() => setConfirmingDelete(false)}>
          <p>
            “{entry.title}” will be gone for good. This cannot be undone.
          </p>
          <div className="editor-actions">
            <button
              type="button"
              className="btn btn-link-ghost"
              onClick={() => setConfirmingDelete(false)}
            >
              Keep it
            </button>
            <button type="button" className="btn btn-primary" onClick={handleDelete}>
              Yes, delete
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}

export default DiaryEntryView
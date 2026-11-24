import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import EmptyState from '../components/EmptyState'
import LoadingState from '../components/LoadingState'
import ErrorState from '../components/ErrorState'
import Modal from '../components/Modal'
import { getMood } from '../data/moods'
import { api } from '../services/api'
import { useAsync } from '../hooks/useAsync'
import { formatLong } from '../utils/dates'

function DiaryEntryView() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const { data, status, error, reload } = useAsync(
    () => api.get(`/entries/${encodeURIComponent(id)}`),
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

  if (data === null) return <LoadingState />

  const entry = data.entry
  const mood = getMood(entry.mood)

  async function handleDelete() {
    setDeleting(true)
    setDeleteError('')

    try {
      await api.delete(`/entries/${entry.id}`)
      navigate('/diary', { replace: true })
    } catch (err) {
      setDeleteError(err.message)
      setDeleting(false)
    }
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

        <div className="entry-content">{entry.content || 'Nothing written yet...'}</div>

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
        <Modal title="Delete this entry?" onClose={() => !deleting && setConfirmingDelete(false)}>
          <p>“{entry.title}” will be gone for good. This cannot be undone.</p>
          {deleteError && <p className="field-error">{deleteError}</p>}
          <div className="editor-actions">
            <button
              type="button"
              className="btn btn-link-ghost"
              onClick={() => setConfirmingDelete(false)}
              disabled={deleting}
            >
              Keep it
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? 'Deleting...' : 'Yes, delete'}
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}

export default DiaryEntryView
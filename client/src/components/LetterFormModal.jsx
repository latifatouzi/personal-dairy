import { useState } from 'react'
import Modal from './Modal'
import { api } from '../services/api'
import { inDaysISO, inMonthsISO } from '../utils/dates'

const BODY_MAX = 5000

const PRESETS = [
  { label: '1 month', months: 1 },
  { label: '6 months', months: 6 },
  { label: '1 year', months: 12 },
]

function LetterFormModal({ onCreated, onClose }) {
  const tomorrow = inDaysISO(1)

  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [openOn, setOpenOn] = useState(inMonthsISO(1))
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    if (busy) return

    const newErrors = {}
    if (!body.trim()) newErrors.body = 'Write a few words to your future self.'
    if (!openOn) newErrors.openOn = 'Choose when this letter can be opened.'
    else if (openOn < tomorrow) newErrors.openOn = 'Choose a date in the future.'

    setErrors(newErrors)
    setFormError('')
    if (Object.keys(newErrors).length > 0) return

    setBusy(true)

    try {
      await api.post('/letters', { title: title.trim(), body, openOn })
      onCreated()
    } catch (error) {
      const fields = error.fields ?? {}
      setErrors(fields)
      setFormError(Object.keys(fields).length > 0 ? '' : error.message)
      setBusy(false)
    }
  }

  return (
    <Modal title="Letter to future me" onClose={busy ? () => {} : onClose}>
      <form onSubmit={handleSubmit} noValidate>
        {formError && (
          <p className="auth-error" role="alert">
            {formError}
          </p>
        )}

        <div className="field">
          <label htmlFor="letter-title">Title (optional)</label>
          <input
            id="letter-title"
            type="text"
            maxLength={60}
            placeholder="A letter to future me"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          {errors.title && <p className="field-error">{errors.title}</p>}
        </div>

        <div className="field">
          <label htmlFor="letter-body">Dear future me...</label>
          <textarea
            id="letter-body"
            className="letter-paper"
            maxLength={BODY_MAX}
            placeholder="What do you want to tell her?"
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
          <div className="field-footer">
            {errors.body ? <p className="field-error">{errors.body}</p> : <span />}
            <span className="word-count">
              {body.length}/{BODY_MAX}
            </span>
          </div>
        </div>

        <div className="field">
          <label htmlFor="letter-date">Open on</label>
          <input
            id="letter-date"
            type="date"
            min={tomorrow}
            value={openOn}
            onChange={(event) => setOpenOn(event.target.value)}
          />
          <div className="letter-presets">
            {PRESETS.map((preset) => {
              const presetDate = inMonthsISO(preset.months)
              return (
                <button
                  key={preset.label}
                  type="button"
                  className={openOn === presetDate ? 'album-tab active' : 'album-tab'}
                  onClick={() => setOpenOn(presetDate)}
                >
                  In {preset.label}
                </button>
              )
            })}
          </div>
          {errors.openOn && <p className="field-error">{errors.openOn}</p>}
        </div>

        <div className="editor-actions">
          <button type="button" className="btn btn-link-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Sealing...' : 'Seal the letter 💌'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default LetterFormModal
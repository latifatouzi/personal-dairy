import { useState, useRef } from 'react'
import { ImagePlus } from 'lucide-react'
import Modal from './Modal'
import TagInput from './TagInput'
import { api } from '../services/api'
import { todayISO } from '../utils/dates'

const MAX_SIZE = 5 * 1024 * 1024 // 5 Mo, comme le serveur
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

function MemoryFormModal({ albums, defaultAlbumId, onCreated, onClose }) {
  const today = todayISO()
  const fileInput = useRef(null)

  const [photo, setPhoto] = useState(null)
  const [caption, setCaption] = useState('')
  const [date, setDate] = useState(today)
  const [albumId, setAlbumId] = useState(defaultAlbumId)
  const [tags, setTags] = useState([])
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  function handleFile(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return

    // Ces deux contrôles ne sont qu'un confort : le serveur revérifie le VRAI type du fichier
    if (!ALLOWED_TYPES.includes(file.type)) {
      setErrors((previous) => ({
        ...previous,
        photo: 'Only JPEG, PNG, WebP or GIF photos are accepted.',
      }))
      return
    }
    if (file.size > MAX_SIZE) {
      setErrors((previous) => ({ ...previous, photo: 'That photo is too big (5 MB max).' }))
      return
    }

    if (photo) URL.revokeObjectURL(photo.url)
    setPhoto({ file, url: URL.createObjectURL(file) })
    setErrors((previous) => ({ ...previous, photo: '' }))
  }

  function handleClose() {
    if (photo) URL.revokeObjectURL(photo.url)
    onClose()
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (busy) return

    const newErrors = {}
    if (!photo) newErrors.photo = 'Choose a photo for your memory.'
    if (!date) newErrors.date = 'Pick a date.'

    setErrors(newErrors)
    setFormError('')
    if (Object.keys(newErrors).length > 0) return

    // Un envoi de fichier utilise FormData : des champs texte + le fichier, dans un seul paquet
    const form = new FormData()
    form.append('caption', caption.trim())
    form.append('date', date)
    form.append('tags', JSON.stringify(tags))
    if (albumId) form.append('albumId', albumId)
    form.append('photo', photo.file)

    setBusy(true)

    try {
      await api.post('/memories', form)
      URL.revokeObjectURL(photo.url)
      onCreated()
    } catch (error) {
      const fields = error.fields ?? {}
      setErrors(fields)
      setFormError(Object.keys(fields).length > 0 ? '' : error.message)
      setBusy(false)
    }
  }

  return (
    <Modal title="New memory" onClose={busy ? () => {} : handleClose}>
      <form onSubmit={handleSubmit} noValidate>
        {formError && (
          <p className="auth-error" role="alert">
            {formError}
          </p>
        )}

        <div className="field">
          <label>Photo</label>
          <button
            type="button"
            className={photo ? 'memory-pick has-photo' : 'memory-pick'}
            onClick={() => fileInput.current.click()}
          >
            {photo ? (
              <img src={photo.url} alt="Preview" />
            ) : (
              <>
                <ImagePlus size={28} />
                <span>Choose a photo</span>
              </>
            )}
          </button>
          {photo && <p className="memory-pick-hint">Click the photo to change it.</p>}
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            hidden
            onChange={handleFile}
          />
          {errors.photo && <p className="field-error">{errors.photo}</p>}
        </div>

        <div className="field">
          <label htmlFor="memory-caption">Caption</label>
          <input
            id="memory-caption"
            type="text"
            maxLength={60}
            placeholder="A few words about this moment..."
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
          />
          {errors.caption && <p className="field-error">{errors.caption}</p>}
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="memory-date">Date</label>
            <input
              id="memory-date"
              type="date"
              max={today}
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
            {errors.date && <p className="field-error">{errors.date}</p>}
          </div>

          <div className="field">
            <label htmlFor="memory-album">Album</label>
            <select
              id="memory-album"
              value={albumId}
              onChange={(event) => setAlbumId(event.target.value)}
            >
              <option value="">No album</option>
              {albums.map((album) => (
                <option key={album.id} value={album.id}>
                  {album.emoji} {album.name}
                </option>
              ))}
            </select>
            {errors.albumId && <p className="field-error">{errors.albumId}</p>}
          </div>
        </div>

        <div className="field">
          <label>Tags</label>
          <TagInput tags={tags} onChange={setTags} />
          {errors.tags && <p className="field-error">{errors.tags}</p>}
        </div>

        <div className="editor-actions">
          <button type="button" className="btn btn-link-ghost" onClick={handleClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Uploading...' : 'Save memory'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default MemoryFormModal
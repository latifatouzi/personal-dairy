import { useState, useRef } from 'react'
import { ImagePlus } from 'lucide-react'
import Modal from './Modal'
import TagInput from './TagInput'
import { todayISO } from '../utils/dates'

const MAX_SIZE = 5 * 1024 * 1024 // 5 Mo

function MemoryFormModal({ albums, defaultAlbumId, onSave, onClose }) {
  const fileInput = useRef(null)

  const [photo, setPhoto] = useState(null)
  const [caption, setCaption] = useState('')
  const [date, setDate] = useState(todayISO())
  const [albumId, setAlbumId] = useState(defaultAlbumId)
  const [tags, setTags] = useState([])
  const [errors, setErrors] = useState({})

  function handleFile(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setErrors((previous) => ({ ...previous, photo: 'Please choose an image file.' }))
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

  function handleSubmit(event) {
    event.preventDefault()

    const newErrors = {}
    if (!photo) newErrors.photo = 'Choose a photo for your memory.'
    if (!date) newErrors.date = 'Pick a date.'
    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return

    onSave({
      id: Date.now(),
      caption: caption.trim(),
      date,
      tags,
      albumId,
      image: photo.url,
      file: photo.file,
    })
  }

  return (
    <Modal title="New memory" onClose={handleClose}>
      <form onSubmit={handleSubmit} noValidate>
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
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={handleFile} />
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
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="memory-date">Date</label>
            <input
              id="memory-date"
              type="date"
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
          </div>
        </div>

        <div className="field">
          <label>Tags</label>
          <TagInput tags={tags} onChange={setTags} />
        </div>

        <div className="editor-actions">
          <button type="button" className="btn btn-link-ghost" onClick={handleClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Save memory
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default MemoryFormModal
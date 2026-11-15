import { useRef } from 'react'
import { ImagePlus, X } from 'lucide-react'

const MAX_PHOTOS = 6

function PhotoUploader({ photos, onChange }) {
  const fileInput = useRef(null)

  function handleFiles(event) {
    const chosen = Array.from(event.target.files).filter((file) =>
      file.type.startsWith('image/')
    )

    const room = MAX_PHOTOS - photos.length
    const added = chosen.slice(0, room).map((file) => ({
      id: `${file.name}-${file.lastModified}-${Math.random()}`,
      file,
      url: URL.createObjectURL(file),
    }))

    onChange([...photos, ...added])
    event.target.value = ''
  }

  function removePhoto(photo) {
    URL.revokeObjectURL(photo.url)
    onChange(photos.filter((item) => item.id !== photo.id))
  }

  return (
    <div className="photo-uploader">
      {photos.map((photo) => (
        <div key={photo.id} className="photo-thumb">
          <img src={photo.url} alt="Selected" />
          <button type="button" onClick={() => removePhoto(photo)} aria-label="Remove photo">
            <X size={14} />
          </button>
        </div>
      ))}

      {photos.length < MAX_PHOTOS && (
        <button
          type="button"
          className="photo-add"
          onClick={() => fileInput.current.click()}
        >
          <ImagePlus size={24} />
          <span>Add photos</span>
        </button>
      )}

      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={handleFiles}
      />
    </div>
  )
}

export default PhotoUploader

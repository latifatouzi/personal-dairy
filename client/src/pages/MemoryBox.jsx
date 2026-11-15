import { useState } from 'react'
import { Plus, Trash2, FolderPlus } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import Polaroid from '../components/Polaroid'
import EmptyState from '../components/EmptyState'
import Modal from '../components/Modal'
import MemoryFormModal from '../components/MemoryFormModal'
import { sampleAlbums, sampleMemoryBox } from '../data/sampleData'
import { formatLong } from '../utils/dates'

const TILTS = [-3, 2, -2, 3, -1, 2]
const ALBUM_EMOJIS = ['🌷', '🎀', '⭐', '🍓', '🌙', '💌']

function MemoryBox() {
  const [memories, setMemories] = useState(sampleMemoryBox)
  const [albums, setAlbums] = useState(sampleAlbums)
  const [activeAlbum, setActiveAlbum] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [viewingId, setViewingId] = useState(null)

  const [creatingAlbum, setCreatingAlbum] = useState(false)
  const [albumName, setAlbumName] = useState('')
  const [albumError, setAlbumError] = useState('')

  // ----- Valeurs calculées -----
  const visibleMemories = memories
    .filter((memory) => activeAlbum === 'all' || memory.albumId === activeAlbum)
    .sort((a, b) => b.date.localeCompare(a.date))

  const viewing = memories.find((memory) => memory.id === viewingId)
  const viewingAlbum = viewing ? albums.find((album) => album.id === viewing.albumId) : null

  function countIn(albumId) {
    return memories.filter((memory) => memory.albumId === albumId).length
  }

  // ----- Actions -----
  function addMemory(memory) {
    setMemories([memory, ...memories])
    setShowForm(false)
  }

  function deleteMemory(memory) {
    if (!window.confirm('Delete this memory? This cannot be undone.')) return

    if (memory.image && memory.image.startsWith('blob:')) {
      URL.revokeObjectURL(memory.image)
    }
    setMemories(memories.filter((item) => item.id !== memory.id))
    setViewingId(null)
  }

  function addAlbum(event) {
    event.preventDefault()
    const name = albumName.trim()

    if (!name) {
      setAlbumError('Give your album a name.')
      return
    }
    if (albums.some((album) => album.name.toLowerCase() === name.toLowerCase())) {
      setAlbumError('You already have an album with this name.')
      return
    }

    const album = {
      id: `album-${Date.now()}`,
      name,
      emoji: ALBUM_EMOJIS[albums.length % ALBUM_EMOJIS.length],
    }
    setAlbums([...albums, album])
    setActiveAlbum(album.id)
    closeAlbumForm()
  }

  function closeAlbumForm() {
    setCreatingAlbum(false)
    setAlbumName('')
    setAlbumError('')
  }

  // ----- Contenu de la galerie -----
  let gallery
  if (memories.length === 0) {
    gallery = (
      <EmptyState
        emoji="📸"
        title="Your memory box is empty"
        text="Add your first photo and start collecting little moments."
        actionLabel="Add a memory"
        onAction={() => setShowForm(true)}
      />
    )
  } else if (visibleMemories.length === 0) {
    gallery = (
      <EmptyState
        emoji="📁"
        title="This album is empty"
        text="Add a memory and choose this album to fill it."
        actionLabel="Add a memory"
        onAction={() => setShowForm(true)}
      />
    )
  } else {
    gallery = (
      <div className="memory-gallery">
        {visibleMemories.map((memory, index) => (
          <button
            key={memory.id}
            type="button"
            className="memory-item"
            onClick={() => setViewingId(memory.id)}
            aria-label={`Open memory: ${memory.caption || 'untitled'}`}
          >
            <Polaroid
              image={memory.image}
              caption={memory.caption}
              date={formatLong(memory.date)}
              tilt={TILTS[index % TILTS.length]}
            />
          </button>
        ))}
      </div>
    )
  }

  return (
    <>
      <div className="diary-top">
        <PageHeader title="Memory Box" subtitle="little moments worth keeping..." />
        <button type="button" className="btn btn-primary btn-icon" onClick={() => setShowForm(true)}>
          <Plus size={18} /> Add memory
        </button>
      </div>

      {/* ----- Albums ----- */}
      <section className="album-bar">
        <button
          type="button"
          className={activeAlbum === 'all' ? 'album-tab active' : 'album-tab'}
          onClick={() => setActiveAlbum('all')}
        >
          ✨ All ({memories.length})
        </button>

        {albums.map((album) => (
          <button
            key={album.id}
            type="button"
            className={activeAlbum === album.id ? 'album-tab active' : 'album-tab'}
            onClick={() => setActiveAlbum(album.id)}
          >
            {album.emoji} {album.name} ({countIn(album.id)})
          </button>
        ))}

        {creatingAlbum ? (
          <form className="album-form" onSubmit={addAlbum}>
            <input
              type="text"
              autoFocus
              maxLength={30}
              placeholder="Album name"
              value={albumName}
              onChange={(event) => {
                setAlbumName(event.target.value)
                setAlbumError('')
              }}
            />
            <button type="submit" className="btn btn-primary">
              Add
            </button>
            <button type="button" className="btn btn-link-ghost" onClick={closeAlbumForm}>
              Cancel
            </button>
          </form>
        ) : (
          <button type="button" className="album-tab album-new" onClick={() => setCreatingAlbum(true)}>
            <FolderPlus size={16} /> New album
          </button>
        )}
      </section>
      {albumError && <p className="field-error">{albumError}</p>}

      {gallery}

      {/* ----- Ajouter un souvenir ----- */}
      {showForm && (
        <MemoryFormModal
          albums={albums}
          defaultAlbumId={activeAlbum === 'all' ? '' : activeAlbum}
          onSave={addMemory}
          onClose={() => setShowForm(false)}
        />
      )}

      {/* ----- Voir un souvenir en grand ----- */}
      {viewing && (
        <Modal title={viewing.caption || 'Memory'} onClose={() => setViewingId(null)}>
          <div className="memory-detail">
            <Polaroid
              image={viewing.image}
              caption={viewing.caption}
              date={formatLong(viewing.date)}
            />
          </div>

          <div className="memory-detail-meta">
            {viewingAlbum && (
              <span className="badge badge-category">
                {viewingAlbum.emoji} {viewingAlbum.name}
              </span>
            )}
            {viewing.tags.length > 0 && (
              <div className="entry-tags">
                {viewing.tags.map((tag) => (
                  <span key={tag}>#{tag}</span>
                ))}
              </div>
            )}
          </div>

          <div className="editor-actions">
            <button
              type="button"
              className="btn btn-secondary btn-icon"
              onClick={() => deleteMemory(viewing)}
            >
              <Trash2 size={16} /> Delete
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}

export default MemoryBox
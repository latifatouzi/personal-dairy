import { useState } from 'react'
import { Plus, Trash2, FolderPlus } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import Polaroid from '../components/Polaroid'
import EmptyState from '../components/EmptyState'
import LoadingState from '../components/LoadingState'
import ErrorState from '../components/ErrorState'
import Modal from '../components/Modal'
import ConfirmModal from '../components/ConfirmModal'
import MemoryFormModal from '../components/MemoryFormModal'
import { api } from '../services/api'
import { useAsync } from '../hooks/useAsync'
import { formatLong } from '../utils/dates'

const TILTS = [-3, 2, -2, 3, -1, 2]

function MemoryBox() {
  const [activeAlbum, setActiveAlbum] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [viewingId, setViewingId] = useState(null)
  const [confirmingMemoryDelete, setConfirmingMemoryDelete] = useState(false)
  const [confirmingAlbumDelete, setConfirmingAlbumDelete] = useState(false)

  const [creatingAlbum, setCreatingAlbum] = useState(false)
  const [albumName, setAlbumName] = useState('')
  const [albumError, setAlbumError] = useState('')
  const [albumBusy, setAlbumBusy] = useState(false)

  // Albums et souvenirs en parallèle : une seule attente
  const { data, status, error, reload } = useAsync(async () => {
    const [albumsData, memoriesData] = await Promise.all([
      api.get('/albums'),
      api.get('/memories'),
    ])
    return { albums: albumsData.albums, memories: memoriesData.memories }
  }, [])

  const albums = data?.albums ?? []
  const memories = data?.memories ?? []

  // Si l'album choisi n'existe plus (ou n'est pas encore chargé), on retombe sur "All"
  const currentAlbum = albums.some((album) => album.id === activeAlbum) ? activeAlbum : 'all'
  const currentAlbumObj = albums.find((album) => album.id === currentAlbum)

  // Le serveur renvoie déjà les souvenirs du plus récent au plus ancien
  const visibleMemories = memories.filter(
    (memory) => currentAlbum === 'all' || memory.albumId === currentAlbum
  )

  const viewing = memories.find((memory) => memory.id === viewingId)
  const viewingAlbum = viewing ? albums.find((album) => album.id === viewing.albumId) : null

  function closeViewing() {
    setViewingId(null)
    setConfirmingMemoryDelete(false)
  }

  function closeAlbumForm() {
    setCreatingAlbum(false)
    setAlbumName('')
    setAlbumError('')
  }

  async function addAlbum(event) {
    event.preventDefault()
    if (albumBusy) return

    const name = albumName.trim()
    if (!name) {
      setAlbumError('Give your album a name.')
      return
    }

    setAlbumBusy(true)
    setAlbumError('')

    try {
      const result = await api.post('/albums', { name })
      setActiveAlbum(result.album.id)
      closeAlbumForm()
      reload()
    } catch (err) {
      setAlbumError(err.fields?.name ?? err.message)
    } finally {
      setAlbumBusy(false)
    }
  }

  async function confirmMemoryDelete() {
    await api.delete(`/memories/${viewing.id}`)
    closeViewing()
    reload()
  }

  async function confirmAlbumDelete() {
    await api.delete(`/albums/${currentAlbum}`)
    setConfirmingAlbumDelete(false)
    setActiveAlbum('all')
    reload()
  }

  // ----- Contenu principal -----
  let body

  if (status === 'error') {
    body = <ErrorState error={error} onRetry={reload} />
  } else if (data === null) {
    body = <LoadingState text="Opening your memory box... 📸" />
  } else {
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
        <div className={status === 'loading' ? 'memory-gallery is-refreshing' : 'memory-gallery'}>
          {visibleMemories.map((memory, index) => (
            <button
              key={memory.id}
              type="button"
              className="memory-item"
              onClick={() => setViewingId(memory.id)}
              aria-label={`Open memory: ${memory.caption || 'untitled'}`}
            >
              <Polaroid
                image={memory.imageUrl}
                caption={memory.caption}
                date={formatLong(memory.date)}
                tilt={TILTS[index % TILTS.length]}
              />
            </button>
          ))}
        </div>
      )
    }

    body = (
      <>
        <section className="album-bar">
          <button
            type="button"
            className={currentAlbum === 'all' ? 'album-tab active' : 'album-tab'}
            onClick={() => setActiveAlbum('all')}
          >
            ✨ All ({memories.length})
          </button>

          {albums.map((album) => (
            <button
              key={album.id}
              type="button"
              className={currentAlbum === album.id ? 'album-tab active' : 'album-tab'}
              onClick={() => setActiveAlbum(album.id)}
            >
              {album.emoji} {album.name} ({album.memoryCount})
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
              <button type="submit" className="btn btn-primary" disabled={albumBusy}>
                {albumBusy ? 'Adding...' : 'Add'}
              </button>
              <button
                type="button"
                className="btn btn-link-ghost"
                onClick={closeAlbumForm}
                disabled={albumBusy}
              >
                Cancel
              </button>
            </form>
          ) : (
            <button
              type="button"
              className="album-tab album-new"
              onClick={() => setCreatingAlbum(true)}
            >
              <FolderPlus size={16} /> New album
            </button>
          )}

          {currentAlbumObj && (
            <button
              type="button"
              className="album-tab album-new"
              onClick={() => setConfirmingAlbumDelete(true)}
            >
              <Trash2 size={16} /> Delete this album
            </button>
          )}
        </section>
        {albumError && <p className="field-error">{albumError}</p>}

        {gallery}
      </>
    )
  }

  return (
    <>
      <div className="diary-top">
        <PageHeader title="Memory Box" subtitle="little moments worth keeping..." />
        {data !== null && (
          <button
            type="button"
            className="btn btn-primary btn-icon"
            onClick={() => setShowForm(true)}
          >
            <Plus size={18} /> Add memory
          </button>
        )}
      </div>

      {body}

      {/* ----- Ajouter un souvenir ----- */}
      {showForm && data !== null && (
        <MemoryFormModal
          albums={albums}
          defaultAlbumId={currentAlbum === 'all' ? '' : String(currentAlbum)}
          onCreated={() => {
            setShowForm(false)
            reload()
          }}
          onClose={() => setShowForm(false)}
        />
      )}

      {/* ----- Voir un souvenir en grand ----- */}
      {viewing && !confirmingMemoryDelete && (
        <Modal title={viewing.caption || 'Memory'} onClose={closeViewing}>
          <div className="memory-detail">
            <Polaroid
              image={viewing.imageUrl}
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
              onClick={() => setConfirmingMemoryDelete(true)}
            >
              <Trash2 size={16} /> Delete
            </button>
          </div>
        </Modal>
      )}

      {/* ----- Confirmer la suppression d'un souvenir ----- */}
      {viewing && confirmingMemoryDelete && (
        <ConfirmModal
          title="Delete this memory?"
          text="The photo will be deleted for good. This cannot be undone."
          onConfirm={confirmMemoryDelete}
          onClose={() => setConfirmingMemoryDelete(false)}
        />
      )}

      {/* ----- Confirmer la suppression d'un album ----- */}
      {confirmingAlbumDelete && currentAlbumObj && (
        <ConfirmModal
          title="Delete this album?"
          text={`“${currentAlbumObj.name}” will be removed. Its ${currentAlbumObj.memoryCount} ${
            currentAlbumObj.memoryCount === 1 ? 'memory stays' : 'memories stay'
          } in your Memory Box, without an album.`}
          onConfirm={confirmAlbumDelete}
          onClose={() => setConfirmingAlbumDelete(false)}
        />
      )}
    </>
  )
}

export default MemoryBox
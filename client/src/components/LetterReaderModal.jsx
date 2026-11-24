import { useState } from 'react'
import Modal from './Modal'
import { api } from '../services/api'
import { useAsync } from '../hooks/useAsync'
import { formatLong } from '../utils/dates'

function LetterReaderModal({ letter, onClose, onOpened }) {
  // La lettre renvoyée par le serveur quand on vient de briser le sceau
  const [justOpened, setJustOpened] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const alreadyOpened = letter.status === 'opened'

  // Une lettre déjà ouverte : on va chercher son texte (la liste n'en contient jamais)
  const loaded = useAsync(
    () => (alreadyOpened ? api.get(`/letters/${letter.id}`) : Promise.resolve(null)),
    [letter.id, alreadyOpened]
  )

  const full = justOpened ?? loaded.data?.letter ?? null
  const hasText = full !== null && typeof full.body === 'string'

  async function breakSeal() {
    setBusy(true)
    setError('')

    try {
      const result = await api.post(`/letters/${letter.id}/open`)
      setJustOpened(result.letter)
      onOpened()
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  let content

  if (hasText) {
    content = (
      <>
        <p className="letter-meta">
          Written on {formatLong(full.writtenOn)} · Opened on {formatLong(full.openedAt)}
        </p>
        <div className="letter-read">{full.body}</div>
      </>
    )
  } else if (alreadyOpened) {
    content =
      loaded.status === 'error' ? (
        <div className="letter-seal">
          <p className="field-error">{loaded.error.message}</p>
          <button type="button" className="btn btn-secondary" onClick={loaded.reload}>
            Try again
          </button>
        </div>
      ) : (
        <p className="loading-state">Unfolding the letter... 💌</p>
      )
  } else {
    content = (
      <div className="letter-seal">
        <div className="seal" aria-hidden="true">
          💌
        </div>
        <p className="handwritten">
          This letter has been waiting since {formatLong(letter.writtenOn)}.
        </p>
        {error && <p className="field-error">{error}</p>}
        <button type="button" className="btn btn-primary" onClick={breakSeal} disabled={busy}>
          {busy ? 'Opening...' : 'Break the seal'}
        </button>
      </div>
    )
  }

  return (
    <Modal title={letter.title} onClose={onClose}>
      {content}
    </Modal>
  )
}

export default LetterReaderModal
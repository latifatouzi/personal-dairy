import { useState } from 'react'
import Modal from './Modal'

function ConfirmModal({
  title,
  text,
  confirmLabel = 'Yes, delete',
  cancelLabel = 'Keep it',
  onConfirm,
  onClose,
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleConfirm() {
    setBusy(true)
    setError('')

    try {
      await onConfirm()
      // Succès : c'est le parent qui ferme la fenêtre
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <Modal title={title} onClose={busy ? () => {} : onClose}>
      <p>{text}</p>
      {error && <p className="field-error">{error}</p>}
      <div className="editor-actions">
        <button type="button" className="btn btn-link-ghost" onClick={onClose} disabled={busy}>
          {cancelLabel}
        </button>
        <button type="button" className="btn btn-primary" onClick={handleConfirm} disabled={busy}>
          {busy ? 'Deleting...' : confirmLabel}
        </button>
      </div>
    </Modal>
  )
}

export default ConfirmModal
import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { validateAlbumName } from '../utils/memory-validators.js'
import { parseId, sendInvalid } from '../utils/http.js'
import { listAlbums, createAlbum, renameAlbum, deleteAlbum } from '../db/queries/albums.js'

const router = Router()

router.use(requireAuth)

function notFound(res) {
  return res.status(404).json({ error: 'Album not found.' })
}

function nameTaken(res) {
  return res.status(409).json({
    error: 'Please check the form.',
    fields: { name: 'You already have an album with this name.' },
  })
}

router.get('/', (req, res) => {
  res.json({ albums: listAlbums(req.user.id) })
})

router.post('/', (req, res) => {
  const { errors, values } = validateAlbumName(req.body)
  if (Object.keys(errors).length > 0) return sendInvalid(res, errors)

  try {
    res.status(201).json({ album: createAlbum(req.user.id, values.name) })
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') return nameTaken(res)
    throw error
  }
})

router.put('/:id', (req, res) => {
  const id = parseId(req.params.id)
  if (id === null) return notFound(res)

  const { errors, values } = validateAlbumName(req.body)
  if (Object.keys(errors).length > 0) return sendInvalid(res, errors)

  try {
    const album = renameAlbum(req.user.id, id, values.name)
    if (!album) return notFound(res)

    res.json({ album })
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') return nameTaken(res)
    throw error
  }
})

router.delete('/:id', (req, res) => {
  const id = parseId(req.params.id)
  if (id === null) return notFound(res)

  if (!deleteAlbum(req.user.id, id)) return notFound(res)

  res.status(204).end()
})

export default router
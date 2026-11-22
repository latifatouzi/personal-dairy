import { Router } from 'express'
import fs from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { requireAuth } from '../middleware/auth.js'
import { receivePhoto } from '../middleware/upload.js'
import { UPLOAD_DIR } from '../config/uploads.js'
import { detectImageType, MIME_BY_EXT } from '../utils/image-type.js'
import { validateMemory } from '../utils/memory-validators.js'
import { parseId, sendInvalid } from '../utils/http.js'
import {
  albumBelongsTo,
  listMemories,
  getMemory,
  getMemoryImage,
  createMemory,
  updateMemory,
  deleteMemory,
} from '../db/queries/memories.js'

const router = Router()

// Le vigile passe AVANT la lecture du fichier : un envoi anonyme est refusé tout de suite
router.use(requireAuth)

// Les seuls noms de fichiers qu'on accepte de lire sur le disque : ceux qu'on génère nous-mêmes
const SAFE_FILENAME = /^[0-9a-f-]{36}\.(jpg|png|webp|gif)$/

function notFound(res) {
  return res.status(404).json({ error: 'Memory not found.' })
}

router.get('/', (req, res) => {
  const album = typeof req.query.album === 'string' ? req.query.album : ''

  if (album && album !== 'none' && !parseId(album)) {
    return sendInvalid(res, { album: 'Use an album id or "none".' })
  }

  res.json({ memories: listMemories(req.user.id, { album }) })
})

// Ajouter un souvenir : photo (champ "photo") + caption, date, tags, albumId
router.post('/', receivePhoto, async (req, res) => {
  const { errors, values } = validateMemory(req.body)

  let type = null
  if (!req.file) {
    errors.photo = 'Choose a photo for your memory.'
  } else {
    type = detectImageType(req.file.buffer)
    if (!type) errors.photo = 'Only JPEG, PNG, WebP or GIF photos are accepted.'
  }

  if (!errors.albumId && values.albumId !== null && !albumBelongsTo(req.user.id, values.albumId)) {
    errors.albumId = 'Unknown album.'
  }

  // Tout est vérifié AVANT d'écrire le moindre fichier
  if (Object.keys(errors).length > 0) return sendInvalid(res, errors)

  // Nom aléatoire, extension décidée par le VRAI type du fichier : jamais le nom envoyé
  const filename = `${randomUUID()}.${type.ext}`
  const filePath = path.join(UPLOAD_DIR, filename)

  await fs.writeFile(filePath, req.file.buffer, { flag: 'wx' })

  try {
    const memory = createMemory(req.user.id, { ...values, imagePath: filename })
    res.status(201).json({ memory })
  } catch (error) {
    // La base a refusé : on ne laisse pas un fichier orphelin sur le disque
    await fs.rm(filePath, { force: true })
    throw error
  }
})

router.get('/:id', (req, res) => {
  const id = parseId(req.params.id)
  if (id === null) return notFound(res)

  const memory = getMemory(req.user.id, id)
  if (!memory) return notFound(res)

  res.json({ memory })
})

// La photo elle-même : seulement pour sa propriétaire
router.get('/:id/image', (req, res) => {
  const id = parseId(req.params.id)
  if (id === null) return notFound(res)

  const filename = getMemoryImage(req.user.id, id)
  if (!filename || !SAFE_FILENAME.test(filename)) return notFound(res)

  res.set({
    'Content-Type': MIME_BY_EXT[path.extname(filename).slice(1)],
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'",
    'Cache-Control': 'private, no-cache',
  })

  res.sendFile(filename, { root: UPLOAD_DIR, dotfiles: 'deny' }, (error) => {
    if (error && !res.headersSent) notFound(res)
  })
})

// Modifier légende, date, tags et album (la photo ne change pas)
router.put('/:id', (req, res) => {
  const id = parseId(req.params.id)
  if (id === null) return notFound(res)

  const { errors, values } = validateMemory(req.body)

  if (!errors.albumId && values.albumId !== null && !albumBelongsTo(req.user.id, values.albumId)) {
    errors.albumId = 'Unknown album.'
  }
  if (Object.keys(errors).length > 0) return sendInvalid(res, errors)

  const memory = updateMemory(req.user.id, id, values)
  if (!memory) return notFound(res)

  res.json({ memory })
})

router.delete('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  if (id === null) return notFound(res)

  const filename = deleteMemory(req.user.id, id)
  if (!filename) return notFound(res)

  if (SAFE_FILENAME.test(filename)) {
    await fs.rm(path.join(UPLOAD_DIR, filename), { force: true })
  }

  res.status(204).end()
})

export default router
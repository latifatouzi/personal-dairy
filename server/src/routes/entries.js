import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { validateEntry, validateEntryFilters } from '../utils/entry-validators.js'
import {
  listEntries,
  getEntry,
  createEntry,
  updateEntry,
  deleteEntry,
} from '../db/queries/entries.js'

const router = Router()

// Le vigile garde TOUTES les routes de ce fichier
router.use(requireAuth)

function parseId(value) {
  return /^\d{1,15}$/.test(value) ? Number(value) : null
}

function notFound(res) {
  return res.status(404).json({ error: 'Entry not found.' })
}

function invalid(res, errors) {
  return res.status(400).json({ error: 'Please check the form.', fields: errors })
}

router.get('/', (req, res) => {
  const { errors, values } = validateEntryFilters(req.query)
  if (Object.keys(errors).length > 0) return invalid(res, errors)

  res.json({ entries: listEntries(req.user.id, values) })
})

router.post('/', (req, res) => {
  const { errors, values } = validateEntry(req.body)
  if (Object.keys(errors).length > 0) return invalid(res, errors)

  const entry = createEntry(req.user.id, values)
  res.status(201).json({ entry })
})

router.get('/:id', (req, res) => {
  const id = parseId(req.params.id)
  if (id === null) return notFound(res)

  const entry = getEntry(req.user.id, id)
  if (!entry) return notFound(res)

  res.json({ entry })
})

router.put('/:id', (req, res) => {
  const id = parseId(req.params.id)
  if (id === null) return notFound(res)

  const { errors, values } = validateEntry(req.body)
  if (Object.keys(errors).length > 0) return invalid(res, errors)

  const entry = updateEntry(req.user.id, id, values)
  if (!entry) return notFound(res)

  res.json({ entry })
})

router.delete('/:id', (req, res) => {
  const id = parseId(req.params.id)
  if (id === null) return notFound(res)

  if (!deleteEntry(req.user.id, id)) return notFound(res)

  res.status(204).end()
})

export default router
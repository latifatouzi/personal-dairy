import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { validateLetter } from '../utils/letter-validators.js'
import { parseId, sendInvalid } from '../utils/http.js'
import {
  listLetters,
  getLetter,
  createLetter,
  openLetter,
  deleteLetter,
} from '../db/queries/letters.js'

const router = Router()

router.use(requireAuth)

function notFound(res) {
  return res.status(404).json({ error: 'Letter not found.' })
}

router.get('/', (req, res) => {
  res.json({ letters: listLetters(req.user.id) })
})

router.post('/', (req, res) => {
  const { errors, values } = validateLetter(req.body)
  if (Object.keys(errors).length > 0) return sendInvalid(res, errors)

  res.status(201).json({ letter: createLetter(req.user.id, values) })
})

router.get('/:id', (req, res) => {
  const id = parseId(req.params.id)
  if (id === null) return notFound(res)

  const letter = getLetter(req.user.id, id)
  if (!letter) return notFound(res)

  res.json({ letter })
})

// Briser le sceau : seulement si la date d'ouverture est arrivée
router.post('/:id/open', (req, res) => {
  const id = parseId(req.params.id)
  if (id === null) return notFound(res)

  const outcome = openLetter(req.user.id, id)

  if (outcome.result === 'not_found') return notFound(res)

  if (outcome.result === 'locked') {
    return res.status(403).json({ error: 'This letter is still sealed.', openOn: outcome.openOn })
  }

  res.json({ letter: outcome.letter })
})

router.delete('/:id', (req, res) => {
  const id = parseId(req.params.id)
  if (id === null) return notFound(res)

  if (!deleteLetter(req.user.id, id)) return notFound(res)

  res.status(204).end()
})

export default router
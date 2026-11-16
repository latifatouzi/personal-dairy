import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { validateMood, validateMoodDate, validateMoodRange } from '../utils/mood-validators.js'
import { isRealDate } from '../utils/entry-validators.js'
import { sendInvalid } from '../utils/http.js'
import { listMoods, saveMood, deleteMood } from '../db/queries/moods.js'

const router = Router()

router.use(requireAuth)

router.get('/', (req, res) => {
  const { errors, values } = validateMoodRange(req.query)
  if (Object.keys(errors).length > 0) return sendInvalid(res, errors)

  res.json({ moods: listMoods(req.user.id, values) })
})

router.put('/:date', (req, res) => {
  const dateError = validateMoodDate(req.params.date)
  if (dateError) return sendInvalid(res, { date: dateError })

  const { errors, values } = validateMood(req.body)
  if (Object.keys(errors).length > 0) return sendInvalid(res, errors)

  res.json({ mood: saveMood(req.user.id, req.params.date, values) })
})

router.delete('/:date', (req, res) => {
  const { date } = req.params

  if (!isRealDate(date) || !deleteMood(req.user.id, date)) {
    return res.status(404).json({ error: 'No mood recorded for this day.' })
  }

  res.status(204).end()
})

export default router
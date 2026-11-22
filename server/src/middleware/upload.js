import multer from 'multer'
import { MAX_PHOTO_BYTES } from '../config/uploads.js'

// Le fichier reste en mémoire : on le vérifie AVANT d'écrire quoi que ce soit sur le disque
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_BYTES, files: 1, fields: 10, fieldSize: 20 * 1024, parts: 12 },
})

// Lit le champ "photo". Transforme les erreurs de multer en réponses claires.
export function receivePhoto(req, res, next) {
  upload.single('photo')(req, res, (error) => {
    if (!error) return next()

    if (error instanceof multer.MulterError) {
      const tooBig = error.code === 'LIMIT_FILE_SIZE'
      const message = tooBig ? 'That photo is too big (5 MB max).' : 'The upload is not valid.'

      return res.status(tooBig ? 413 : 400).json({ error: message, fields: { photo: message } })
    }

    next(error)
  })
}
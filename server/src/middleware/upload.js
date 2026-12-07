import multer from 'multer'
import { MAX_PHOTO_BYTES, MAX_AVATAR_BYTES } from '../config/uploads.js'

// Fabrique un middleware qui lit UN fichier dans le champ `field`, avec une taille maximale
function createReceiver(field, maxBytes, label) {
  // Le fichier reste en mémoire : on le vérifie AVANT d'écrire quoi que ce soit sur le disque
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxBytes, files: 1, fields: 10, fieldSize: 20 * 1024, parts: 12 },
  })

  return function receive(req, res, next) {
    upload.single(field)(req, res, (error) => {
      if (!error) return next()

      if (error instanceof multer.MulterError) {
        const tooBig = error.code === 'LIMIT_FILE_SIZE'
        const message = tooBig ? `That photo is too big (${label} max).` : 'The upload is not valid.'

        return res.status(tooBig ? 413 : 400).json({ error: message, fields: { [field]: message } })
      }

      next(error)
    })
  }
}

export const receivePhoto = createReceiver('photo', MAX_PHOTO_BYTES, '5 MB')
export const receiveAvatar = createReceiver('avatar', MAX_AVATAR_BYTES, '2 MB')
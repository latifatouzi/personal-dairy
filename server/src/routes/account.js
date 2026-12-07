import { Router } from 'express'
import fs from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { requireAuth } from '../middleware/auth.js'
import { receiveAvatar } from '../middleware/upload.js'
import { UPLOAD_DIR } from '../config/uploads.js'
import { detectImageType, MIME_BY_EXT } from '../utils/image-type.js'
import {
  validateProfile,
  validateTheme,
  validatePasswordChange,
  validateDeleteAccount,
} from '../utils/account-validators.js'
import { sendInvalid } from '../utils/http.js'
import { todayISO } from '../utils/dates.js'
import { clearSession } from '../utils/session.js'
import {
  findUserById,
  findPasswordHash,
  updateProfile,
  updateTheme,
  updatePasswordHash,
  getAvatarFilename,
  setAvatar,
  clearAvatar,
  deleteUserAndCollectFiles,
} from '../db/queries/users.js'
import { exportEntries } from '../db/queries/entries.js'
import { listMoods } from '../db/queries/moods.js'
import { listAlbums } from '../db/queries/albums.js'
import { listMemories } from '../db/queries/memories.js'
import { exportLetters } from '../db/queries/letters.js'

const router = Router()

router.use(requireAuth)

const BCRYPT_ROUNDS = 12

// Les seuls noms de fichiers qu'on accepte de lire ou de supprimer : ceux qu'on génère nous-mêmes
const SAFE_FILENAME = /^[0-9a-f-]{36}\.(jpg|png|webp|gif)$/

async function removeFile(filename) {
  if (filename && SAFE_FILENAME.test(filename)) {
    await fs.rm(path.join(UPLOAD_DIR, filename), { force: true })
  }
}

// ----- Profil -----
router.put('/profile', (req, res) => {
  const { errors, values } = validateProfile(req.body)
  if (Object.keys(errors).length > 0) return sendInvalid(res, errors)

  try {
    res.json({ user: updateProfile(req.user.id, values) })
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      const field = error.message.includes('users.email') ? 'email' : 'username'
      return res.status(409).json({
        error: 'Please check the form.',
        fields: { [field]: `This ${field} is already taken.` },
      })
    }
    throw error
  }
})

// ----- Thème -----
router.put('/theme', (req, res) => {
  const { errors, values } = validateTheme(req.body)
  if (Object.keys(errors).length > 0) return sendInvalid(res, errors)

  res.json({ user: updateTheme(req.user.id, values.theme) })
})

// ----- Mot de passe -----
router.put('/password', async (req, res) => {
  const { errors, values } = validatePasswordChange(req.body)
  if (Object.keys(errors).length > 0) return sendInvalid(res, errors)

  const currentHash = findPasswordHash(req.user.id)
  const ok = await bcrypt.compare(values.currentPassword, currentHash)

  // 400 et non 401 : se tromper de mot de passe ne doit pas être pris pour une session expirée
  if (!ok) {
    return sendInvalid(res, { currentPassword: 'That is not your current password.' })
  }

  const newHash = await bcrypt.hash(values.newPassword, BCRYPT_ROUNDS)
  updatePasswordHash(req.user.id, newHash)

  res.json({ message: 'Password updated.' })
})

// ----- Avatar -----
router.post('/avatar', receiveAvatar, async (req, res) => {
  const errors = {}
  let type = null

  if (!req.file) {
    errors.avatar = 'Choose a photo.'
  } else {
    type = detectImageType(req.file.buffer)
    if (!type) errors.avatar = 'Only JPEG, PNG, WebP or GIF photos are accepted.'
  }

  // Tout est vérifié AVANT d'écrire le moindre fichier
  if (Object.keys(errors).length > 0) return sendInvalid(res, errors)

  // Nom aléatoire, extension décidée par le VRAI type du fichier
  const filename = `${randomUUID()}.${type.ext}`
  await fs.writeFile(path.join(UPLOAD_DIR, filename), req.file.buffer, { flag: 'wx' })

  let previous
  try {
    previous = setAvatar(req.user.id, filename)
  } catch (error) {
    await removeFile(filename) // la base a refusé : pas de fichier orphelin
    throw error
  }

  await removeFile(previous) // l'ancien avatar disparaît du disque
  res.json({ user: findUserById(req.user.id) })
})

router.get('/avatar', (req, res) => {
  const filename = getAvatarFilename(req.user.id)

  if (!filename || !SAFE_FILENAME.test(filename)) {
    return res.status(404).json({ error: 'No profile photo.' })
  }

  res.set({
    'Content-Type': MIME_BY_EXT[path.extname(filename).slice(1)],
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'",
    'Cache-Control': 'private, no-cache',
  })

  res.sendFile(filename, { root: UPLOAD_DIR, dotfiles: 'deny' }, (error) => {
    if (error && !res.headersSent) res.status(404).json({ error: 'No profile photo.' })
  })
})

router.delete('/avatar', async (req, res) => {
  await removeFile(clearAvatar(req.user.id))
  res.json({ user: findUserById(req.user.id) })
})

// ----- Export de TES données (jamais celles de quelqu'un d'autre) -----
router.get('/export', (req, res) => {
  const userId = req.user.id
  const today = todayISO()

  const data = {
    exportedOn: today,
    note: 'Photos are not included. Letters that are still sealed keep their text secret.',
    profile: {
      username: req.user.username,
      email: req.user.email,
      displayName: req.user.displayName,
      bio: req.user.bio,
      theme: req.user.theme,
      createdAt: req.user.createdAt,
    },
    entries: exportEntries(userId),
    moods: listMoods(userId, { from: null, to: null }),
    albums: listAlbums(userId).map(({ id, name, emoji }) => ({ id, name, emoji })),
    memories: listMemories(userId, { album: '' }).map(
      ({ id, caption, date, tags, albumId }) => ({ id, caption, date, tags, albumId })
    ),
    letters: exportLetters(userId),
  }

  res.set({
    'Content-Disposition': `attachment; filename="life-archive-export-${today}.json"`,
    'Cache-Control': 'no-store',
  })
  res.json(data)
})

// ----- Supprimer le compte (action irréversible : le mot de passe est redemandé) -----
router.post('/delete', async (req, res) => {
  const { errors, values } = validateDeleteAccount(req.body)
  if (Object.keys(errors).length > 0) return sendInvalid(res, errors)

  const ok = await bcrypt.compare(values.password, findPasswordHash(req.user.id))
  if (!ok) return sendInvalid(res, { password: 'That password is not right.' })

  const files = deleteUserAndCollectFiles(req.user.id)

  // La base a supprimé les lignes : on supprime maintenant les fichiers (photos et avatar)
  for (const filename of files ?? []) {
    await removeFile(filename)
  }

  clearSession(res)
  res.status(204).end()
})

export default router
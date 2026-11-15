import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { createUser, findLoginRecord, findUserById } from '../db/queries/users.js'
import { validateRegistration, validateLogin } from '../utils/validators.js'
import { issueSession, clearSession } from '../utils/session.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

const BCRYPT_ROUNDS = 12

// Hachage bidon, utilisé quand l'utilisateur n'existe pas (voir la route de connexion)
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', BCRYPT_ROUNDS)

// ----- Inscription -----
router.post('/register', async (req, res) => {
  const { errors, values } = validateRegistration(req.body)

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ error: 'Please check the form.', fields: errors })
  }

  const passwordHash = await bcrypt.hash(values.password, BCRYPT_ROUNDS)

  try {
    const user = createUser({
      username: values.username,
      email: values.email,
      passwordHash,
      displayName: values.displayName,
    })

    issueSession(res, user.id)
    return res.status(201).json({ user })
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

// ----- Connexion -----
router.post('/login', async (req, res) => {
  const { errors, values } = validateLogin(req.body)

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ error: 'Please check the form.', fields: errors })
  }

  const record = findLoginRecord(values.identifier)

  // On compare TOUJOURS un hachage, même si l'utilisateur n'existe pas,
  // pour que la réponse prenne le même temps dans les deux cas.
  const passwordOk = await bcrypt.compare(
    values.password,
    record ? record.password_hash : DUMMY_HASH
  )

  // Même message dans tous les cas : on ne révèle pas si le nom d'utilisateur existe
  if (!record || !passwordOk) {
    return res.status(401).json({ error: 'Incorrect username or password.' })
  }

  issueSession(res, record.id)
  return res.json({ user: findUserById(record.id) })
})

// ----- Déconnexion -----
router.post('/logout', (req, res) => {
  clearSession(res)
  res.json({ message: 'Logged out. See you soon 🎀' })
})

// ----- Qui suis-je ? (protégée) -----
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user })
})

export default router
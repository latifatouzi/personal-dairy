import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { env } from './config/env.js'
import { initDatabase } from './db/init.js'
import authRoutes from './routes/auth.js'
import entryRoutes from './routes/entries.js'
import moodRoutes from './routes/moods.js'
import letterRoutes from './routes/letters.js'
import albumRoutes from './routes/albums.js'
import memoryRoutes from './routes/memories.js'
import accountRoutes from './routes/account.js'
initDatabase()

const app = express()

app.disable('x-powered-by')

// ----- Middlewares : ils s'exécutent sur CHAQUE requête, dans l'ordre -----
app.use(cors({ origin: env.clientUrl, credentials: true }))
// Une entrée de 20 000 caractères avec des emojis peut dépasser la limite par défaut (100 ko)
app.use(express.json({ limit: '256kb' }))
app.use(cookieParser())

// ----- Routes -----
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Life Archive API is awake 🎀' })
})

app.use('/api/auth', authRoutes)
app.use('/api/entries', entryRoutes)
app.use('/api/moods', moodRoutes)
app.use('/api/letters', letterRoutes)
app.use('/api/albums', albumRoutes)
app.use('/api/memories', memoryRoutes)
app.use('/api/account', accountRoutes)

// ----- Route inconnue -----
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' })
})

// ----- Erreurs -----
app.use((err, req, res, next) => {
  // Erreurs causées par le client : on répond clairement, sans bruit dans le terminal
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'The request body is not valid JSON.' })
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'The request is too large.' })
  }

  // Erreur inattendue : détail dans le terminal, message vague pour l'extérieur
  console.error(err)
  res.status(500).json({ error: 'Something went wrong' })
})

app.listen(env.port, () => {
  console.log(`Life Archive API running on http://localhost:${env.port}`)
})
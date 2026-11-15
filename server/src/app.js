import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { env } from './config/env.js'
import { initDatabase } from './db/init.js'
import authRoutes from './routes/auth.js'

initDatabase()

const app = express()

app.disable('x-powered-by')

// ----- Middlewares : ils s'exécutent sur CHAQUE requête, dans l'ordre -----
app.use(cors({ origin: env.clientUrl, credentials: true }))
app.use(express.json())
app.use(cookieParser())

// ----- Routes -----
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Life Archive API is awake 🎀' })
})

app.use('/api/auth', authRoutes)

// ----- Route inconnue -----
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' })
})

// ----- Erreur inattendue -----
app.use((err, req, res, next) => {
  console.error(err)
  res.status(500).json({ error: 'Something went wrong' })
})

app.listen(env.port, () => {
  console.log(`Life Archive API running on http://localhost:${env.port}`)
})
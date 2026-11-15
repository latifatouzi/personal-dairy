import express from 'express'
import cors from 'cors'
import { initDatabase } from './db/init.js'
initDatabase()
const app = express()

const PORT = process.env.PORT || 5000
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173'

// ----- Middlewares : ils s'exécutent sur CHAQUE requête, dans l'ordre -----
app.use(cors({ origin: CLIENT_URL }))
app.use(express.json())

// ----- Routes -----
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Life Archive API is awake 🎀' })
})

// ----- Route inconnue -----
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' })
})

// ----- Erreur inattendue -----
app.use((err, req, res, next) => {
  console.error(err)
  res.status(500).json({ error: 'Something went wrong' })
})

app.listen(PORT, () => {
  console.log(`Life Archive API running on http://localhost:${PORT}`)
})
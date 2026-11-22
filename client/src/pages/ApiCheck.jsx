import { useEffect, useState } from 'react'
import PageHeader from '../components/PageHeader'
import { api, ApiError } from '../services/api'

const CHECKS = [
  {
    name: 'Le serveur répond (GET /api/health)',
    run: async () => (await api.get('/health')).status === 'ok',
  },
  {
    name: 'Sans connexion, /api/auth/me répond 401',
    run: async () => {
      try {
        await api.get('/auth/me')
        return false
      } catch (error) {
        return error instanceof ApiError && error.status === 401
      }
    },
  },
  {
    name: 'Une route inconnue répond 404',
    run: async () => {
      try {
        await api.get('/nimporte-quoi')
        return false
      } catch (error) {
        return error instanceof ApiError && error.status === 404
      }
    },
  },
]

function ApiCheck() {
  const [results, setResults] = useState([])

  useEffect(() => {
    let cancelled = false

    async function runAll() {
      const done = []

      for (const check of CHECKS) {
        try {
          done.push({ name: check.name, ok: await check.run(), message: '' })
        } catch (error) {
          done.push({ name: check.name, ok: false, message: error.message })
        }
      }

      if (!cancelled) setResults(done)
    }

    runAll()

    // Si on quitte la page avant la fin, on n'écrit plus dans l'état
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <>
      <PageHeader title="API check" subtitle="is React talking to the server?" />

      <section className="card">
        {results.length === 0 ? (
          <p>Checking...</p>
        ) : (
          <ul className="check-list">
            {results.map((result) => (
              <li key={result.name}>
                {result.ok ? '✅' : '❌'} {result.name}
                {result.message && <em> : {result.message}</em>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

export default ApiCheck
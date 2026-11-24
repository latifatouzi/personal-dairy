import { useCallback, useEffect, useState } from 'react'

// Charge des données au bon moment et suit leur état : loading, ready ou error.
// `load` retourne une promesse (un appel à l'API). `deps` : ce qui doit relancer le chargement.
export function useAsync(load, deps) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    // On garde les anciennes données à l'écran pendant le rechargement : pas de page qui clignote
    setState((previous) => ({ ...previous, status: 'loading', error: null }))

    load().then(
      (data) => {
        if (!cancelled) setState({ status: 'ready', data, error: null })
      },
      (error) => {
        if (!cancelled) setState({ status: 'error', data: null, error })
      }
    )

    // Si les dépendances changent avant la réponse, la réponse arrivée trop tard est ignorée
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadKey])

  const reload = useCallback(() => setReloadKey((key) => key + 1), [])

  return { ...state, reload }
}
import { useEffect, useState } from 'react'

// Retarde une valeur : elle ne change qu'après `delay` ms sans nouvelle frappe
export function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return debounced
}
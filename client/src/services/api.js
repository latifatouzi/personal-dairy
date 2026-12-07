const BASE = '/api'

// Toutes les erreurs de l'API prennent cette forme : un message, un code, et les champs fautifs
export class ApiError extends Error {
  constructor(message, status, fields = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status // 0 = le serveur est injoignable
    this.fields = fields // ex. { email: 'This email is already taken.' }
  }
}

// Appelée quand la session a expiré en cours d'utilisation (branchée à l'étape suivante)
let unauthorizedHandler = null

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

function buildUrl(path, query) {
  const params = new URLSearchParams()

  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, value)
    }
  }

  const text = params.toString()
  return `${BASE}${path}${text ? `?${text}` : ''}`
}

async function request(method, path, { body, query } = {}) {
  const options = { method, headers: {}, credentials: 'same-origin' }

  if (body instanceof FormData) {
    // Pour un envoi de photo, le navigateur fixe lui-même le Content-Type (avec son séparateur)
    options.body = body
  } else if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json'
    options.body = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(buildUrl(path, query), options)
  } catch {
    throw new ApiError("Can't reach the server. Is it running?", 0)
  }

  // 204 = "c'est fait, rien à renvoyer" (suppressions)
  if (response.status === 204) return null

  const text = await response.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    // réponse qui n'est pas du JSON : on garde null
  }

  if (!response.ok) {
    // Une session expirée sur une route privée : on prévient l'application.
    // Les routes /auth/ sont exclues : un mauvais mot de passe (401) n'est pas une session expirée.
    if (response.status === 401 && !path.startsWith('/auth/') && unauthorizedHandler) {
      unauthorizedHandler()
    }

    throw new ApiError(data?.error ?? 'Something went wrong.', response.status, data?.fields ?? {})
  }

  return data
}

export const api = {
  get: (path, query) => request('GET', path, { query }),
  post: (path, body) => request('POST', path, { body }),
  put: (path, body) => request('PUT', path, { body }),
  delete: (path) => request('DELETE', path),
}
// Télécharge un fichier produit par l'API (l'export de tes données)
export async function downloadFile(path, filename) {
  let response
  try {
    response = await fetch(`${BASE}${path}`, { credentials: 'same-origin' })
  } catch {
    throw new ApiError("Can't reach the server. Is it running?", 0)
  }

  if (!response.ok) {
    let data = null
    try {
      data = await response.json()
    } catch {
      // réponse qui n'est pas du JSON : on garde null
    }

    if (response.status === 401 && unauthorizedHandler) unauthorizedHandler()
    throw new ApiError(data?.error ?? 'Something went wrong.', response.status)
  }

  // Le fichier arrive en mémoire, puis un lien invisible déclenche l'enregistrement
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()

  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export const BASE = 'http://localhost:5000'

export function createChecker() {
  let passed = 0
  let failed = 0

  return {
    check(name, condition) {
      if (condition) {
        passed++
        console.log(`✅ ${name}`)
      } else {
        failed++
        console.log(`❌ ${name}`)
      }
    },
    fail() {
      failed++
    },
    summary() {
      console.log(`\n${passed} réussis, ${failed} échoués`)
      return failed === 0
    },
  }
}

// Envoie une requête comme le ferait le navigateur. rawBody sert à envoyer du texte brut (JSON cassé).
export async function call(path, { method = 'GET', body, rawBody, cookie } = {}) {
  const headers = {}
  const payload = rawBody ?? (body ? JSON.stringify(body) : undefined)

  if (payload !== undefined) headers['Content-Type'] = 'application/json'
  if (cookie) headers.Cookie = cookie

  const res = await fetch(BASE + path, { method, headers, body: payload })

  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    // réponse qui n'est pas du JSON : on garde null
  }

  return { status: res.status, data, setCookie: res.headers.getSetCookie() }
}

// Extrait "la_token=xxxx" de l'en-tête Set-Cookie
export function cookieFrom(result) {
  const line = result.setCookie.find((item) => item.startsWith('la_token='))
  return line ? line.split(';')[0] : null
}

export async function registerUser(username, password) {
  const res = await call('/api/auth/register', {
    method: 'POST',
    body: { username, email: `${username}@example.com`, password },
  })

  return { id: res.data?.user?.id, cookie: cookieFrom(res) }
}
// Envoie un formulaire multipart (photo + champs), comme le ferait un navigateur
export async function callForm(path, { method = 'POST', form, cookie } = {}) {
  const headers = {}
  if (cookie) headers.Cookie = cookie

  const res = await fetch(BASE + path, { method, headers, body: form })

  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    // réponse qui n'est pas du JSON : on garde null
  }

  return { status: res.status, data }
}

// Télécharge une réponse binaire (une photo) avec ses en-têtes
export async function fetchBytes(path, { cookie } = {}) {
  const res = await fetch(BASE + path, { headers: cookie ? { Cookie: cookie } : {} })
  return { status: res.status, headers: res.headers, buffer: Buffer.from(await res.arrayBuffer()) }
}
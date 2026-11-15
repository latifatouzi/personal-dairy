import db from '../config/database.js'

const BASE = 'http://localhost:5000'
const KEEP = process.argv.includes('--keep')

const stamp = Date.now().toString(36)
const username = `test_${stamp}`
const email = `${username}@example.com`
const password = 'Passw0rd-test'

let passed = 0
let failed = 0

function check(name, condition) {
  if (condition) {
    passed++
    console.log(`✅ ${name}`)
  } else {
    failed++
    console.log(`❌ ${name}`)
  }
}

async function call(path, { method = 'GET', body, cookie } = {}) {
  const headers = {}
  if (body) headers['Content-Type'] = 'application/json'
  if (cookie) headers.Cookie = cookie

  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })

  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    // réponse non JSON : on garde null
  }

  return { status: res.status, data, setCookie: res.headers.getSetCookie() }
}

// Extrait "la_token=xxxx" de l'en-tête Set-Cookie
function cookieFrom(result) {
  const line = result.setCookie.find((item) => item.startsWith('la_token='))
  return line ? line.split(';')[0] : null
}

async function run() {
  // ----- Le serveur répond-il ? -----
  const health = await call('/api/health')
  check('Le serveur répond', health.status === 200)

  // ----- Sans connexion -----
  const anon = await call('/api/auth/me')
  check('/me sans connexion → 401', anon.status === 401)

  // ----- Inscription refusée -----
  const weak = await call('/api/auth/register', {
    method: 'POST',
    body: { username, email, password: 'abc' },
  })
  check('Mot de passe trop faible → 400', weak.status === 400 && Boolean(weak.data.fields.password))

  const badName = await call('/api/auth/register', {
    method: 'POST',
    body: { username: 'a!', email, password },
  })
  check("Nom d'utilisateur invalide → 400", badName.status === 400 && Boolean(badName.data.fields.username))

  const weird = await call('/api/auth/register', {
    method: 'POST',
    body: { username: { oops: 1 }, email: 42, password: ['x'] },
  })
  check('Champs de mauvais type → 400 (pas de plantage)', weird.status === 400)

  // ----- Inscription valide -----
  const registered = await call('/api/auth/register', {
    method: 'POST',
    body: { username, email, password, displayName: 'Test Girl' },
  })
  check('Inscription valide → 201', registered.status === 201)
  check('Un cookie de connexion est envoyé', cookieFrom(registered) !== null)
  check(
    'Le cookie est HttpOnly',
    registered.setCookie.some((item) => item.startsWith('la_token=') && item.includes('HttpOnly'))
  )
  check(
    'Le mot de passe et son hachage ne sont pas dans la réponse',
    !JSON.stringify(registered.data).toLowerCase().includes('password')
  )

  // ----- Ce qui est vraiment enregistré -----
  const row = db.prepare('SELECT password_hash FROM users WHERE username = ?').get(username)
  check(
    'La base contient un hachage bcrypt, pas le mot de passe',
    Boolean(row) &&
      row.password_hash !== password &&
      row.password_hash.startsWith('$2') &&
      row.password_hash.length === 60
  )

  // ----- Doublons -----
  const duplicate = await call('/api/auth/register', {
    method: 'POST',
    body: { username: username.toUpperCase(), email: 'other@example.com', password },
  })
  check('Nom déjà pris (même en majuscules) → 409', duplicate.status === 409)

  // ----- Session -----
  const sessionCookie = cookieFrom(registered)
  const me = await call('/api/auth/me', { cookie: sessionCookie })
  check('/me avec le cookie → 200 et bon utilisateur', me.status === 200 && me.data.user.username === username)

  const tampered = sessionCookie.slice(0, -1) + (sessionCookie.endsWith('A') ? 'B' : 'A')
  const forged = await call('/api/auth/me', { cookie: tampered })
  check('Jeton falsifié → 401', forged.status === 401)

  // ----- Connexion -----
  const wrongPassword = await call('/api/auth/login', {
    method: 'POST',
    body: { identifier: username, password: 'Wrong-pass1' },
  })
  const unknownUser = await call('/api/auth/login', {
    method: 'POST',
    body: { identifier: 'nobody_here', password },
  })
  check('Mauvais mot de passe → 401', wrongPassword.status === 401)
  check(
    'Utilisateur inconnu → même réponse 401 que mauvais mot de passe',
    unknownUser.status === 401 && unknownUser.data.error === wrongPassword.data.error
  )

  const loginByName = await call('/api/auth/login', {
    method: 'POST',
    body: { identifier: username, password },
  })
  check('Connexion avec le nom → 200 + cookie', loginByName.status === 200 && cookieFrom(loginByName) !== null)

  const loginByEmail = await call('/api/auth/login', {
    method: 'POST',
    body: { identifier: email.toUpperCase(), password },
  })
  check('Connexion avec l\'email (majuscules ignorées) → 200', loginByEmail.status === 200)

  // ----- Déconnexion -----
  const logout = await call('/api/auth/logout', { method: 'POST', cookie: sessionCookie })
  check(
    'Déconnexion → le cookie est effacé',
    logout.status === 200 && logout.setCookie.some((item) => item.startsWith('la_token=;'))
  )
}

try {
  await run()
} catch (error) {
  console.log('\n❌ Le test a planté. Le serveur tourne-t-il ? (npm run dev dans un autre terminal)')
  console.log(error.cause?.code ?? error.message)
  failed++
} finally {
  if (KEEP) {
    console.log(`\nUtilisateur de test conservé : ${username} (pense à le supprimer ensuite)`)
  } else {
    db.prepare('DELETE FROM users WHERE username = ?').run(username)
  }
  db.close()
}

console.log(`\n${passed} réussis, ${failed} échoués`)
process.exit(failed === 0 ? 0 : 1)
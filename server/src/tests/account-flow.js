import fs from 'node:fs'
import path from 'node:path'
import db from '../config/database.js'
import { UPLOAD_DIR } from '../config/uploads.js'
import { todayISO } from '../utils/dates.js'
import { call, callForm, fetchBytes, createChecker, registerUser } from './helpers.js'

const { check, fail, summary } = createChecker()

const stamp = Date.now().toString(36)
const nameA = `ca_${stamp}`
const nameB = `cb_${stamp}`
const renamedA = `ca2_${stamp}`
const password = 'Passw0rd-test'
const newPassword = 'N3wPassw0rd-test'

const ENTRY_TEXT = `ENTRY-${stamp}`
const OPENED_TEXT = `OPENED-${stamp}`
const READY_TEXT = `READY-${stamp}`
const LOCKED_TEXT = `LOCKED-${stamp}`
const B_TEXT = `BSECRET-${stamp}`

const today = todayISO()
const ids = []

function shift(iso, days) {
  const date = new Date(`${iso}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

// Un vrai petit PNG (1x1 pixel), et d'autres fichiers qui n'ont que la bonne "signature"
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
)
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32)])
const FAKE = Buffer.from('<script>alert("hacked")</script>')
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')

const filesOnDisk = () => fs.readdirSync(UPLOAD_DIR)

function avatarForm({ file = PNG, filename = 'me.png', type = 'image/png', field = 'avatar' } = {}) {
  const form = new FormData()
  if (file) form.append(field, new Blob([file], { type }), filename)
  return form
}

function memoryForm(albumId) {
  const form = new FormData()
  form.append('caption', 'Sea')
  form.append('date', shift(today, -1))
  form.append('tags', '[]')
  form.append('albumId', String(albumId))
  form.append('photo', new Blob([PNG], { type: 'image/png' }), 'sea.png')
  return form
}

// Supprime les fichiers puis les utilisatrices (la base ne supprime pas les fichiers toute seule)
function cleanup() {
  if (ids.length === 0) return

  for (const id of ids) {
    const rows = db
      .prepare(
        `SELECT image_path AS f FROM memories WHERE user_id = ?
         UNION ALL
         SELECT avatar_path FROM users WHERE id = ? AND avatar_path IS NOT NULL`
      )
      .all(id, id)

    for (const row of rows) fs.rmSync(path.join(UPLOAD_DIR, row.f), { force: true })
  }

  db.prepare(`DELETE FROM users WHERE id IN (${ids.map(() => '?').join(', ')})`).run(...ids)
}

async function run() {
  const startFiles = filesOnDisk().length

  const health = await call('/api/health')
  check('Le serveur répond', health.status === 200)

  const A = await registerUser(nameA, password)
  const B = await registerUser(nameB, password)
  ids.push(A.id, B.id)
  check('Deux utilisatrices créées et connectées', Boolean(A.cookie && B.cookie))

  const putAccount = (name, body, cookie = A.cookie) =>
    call(`/api/account/${name}`, { method: 'PUT', body, cookie })
  const post = (url, body, cookie = A.cookie) => call(url, { method: 'POST', body, cookie })
  const me = async (cookie = A.cookie) => (await call('/api/auth/me', { cookie })).data?.user
  const login = (identifier, pw) =>
    call('/api/auth/login', { method: 'POST', body: { identifier, password: pw } })

  const validProfile = (overrides = {}) => ({
    displayName: 'Tisa T',
    username: renamedA,
    email: `${renamedA}@example.com`,
    bio: 'Tea lover',
    ...overrides,
  })

  // ----- Sans connexion -----
  const anon = [
    await call('/api/account/profile', { method: 'PUT', body: validProfile() }),
    await call('/api/account/theme', { method: 'PUT', body: { theme: 'mint' } }),
    await call('/api/account/password', { method: 'PUT', body: { currentPassword: password, newPassword } }),
    await call('/api/account/avatar'),
    await call('/api/account/avatar', { method: 'DELETE' }),
    await call('/api/account/export'),
    await call('/api/account/delete', { method: 'POST', body: { password } }),
  ]
  check('Sans connexion : toutes les routes du compte → 401', anon.every((res) => res.status === 401))

  const anonUpload = await callForm('/api/account/avatar', { form: avatarForm() })
  check(
    "Sans connexion : envoi d'avatar → 401 et aucun fichier écrit",
    anonUpload.status === 401 && filesOnDisk().length === startFiles
  )

  // ----- Profil : données invalides -----
  const invalidProfiles = [
    ['Nom affiché vide', { displayName: '   ' }, 'displayName'],
    ["Nom affiché qui n'est pas du texte", { displayName: { a: 1 } }, 'displayName'],
    ['Nom affiché de plus de 40 caractères', { displayName: 'x'.repeat(41) }, 'displayName'],
    ["Nom d'utilisateur trop court", { username: 'ab' }, 'username'],
    ["Nom d'utilisateur avec des caractères interdits", { username: 'tisa!' }, 'username'],
    ['Email invalide', { email: 'abc' }, 'email'],
    ['Bio de plus de 160 caractères', { bio: 'x'.repeat(161) }, 'bio'],
    ["Bio qui n'est pas du texte", { bio: ['x'] }, 'bio'],
  ]

  for (const [name, overrides, field] of invalidProfiles) {
    const res = await putAccount('profile', validProfile(overrides))
    check(`Refusé → 400 : ${name}`, res.status === 400 && Boolean(res.data?.fields?.[field]))
  }

  const broken = await call('/api/account/profile', {
    method: 'PUT',
    cookie: A.cookie,
    rawBody: '{"displayName": ',
  })
  check('JSON cassé → 400 (pas de plantage)', broken.status === 400)

  // ----- Profil : conflits avec B -----
  const takenName = await putAccount('profile', validProfile({ username: nameB.toUpperCase() }))
  check(
    "Nom d'utilisateur de B (même en majuscules) → 409",
    takenName.status === 409 && Boolean(takenName.data?.fields?.username)
  )

  const takenEmail = await putAccount('profile', validProfile({ email: `${nameB}@example.com` }))
  check('Email de B → 409', takenEmail.status === 409 && Boolean(takenEmail.data?.fields?.email))

  // ----- Profil : modification valide -----
  const updated = await putAccount(
    'profile',
    validProfile({ username: renamedA.toUpperCase(), bio: '  Tea lover  ' })
  )
  check(
    'Modification valide → 200 (nom en minuscules, bio nettoyée)',
    updated.status === 200 &&
      updated.data?.user?.username === renamedA &&
      updated.data.user.displayName === 'Tisa T' &&
      updated.data.user.bio === 'Tea lover' &&
      updated.data.user.email === `${renamedA}@example.com`
  )

  const meAfter = await me()
  check('/me reflète la modification', meAfter?.username === renamedA && meAfter?.bio === 'Tea lover')

  const loginNew = await login(renamedA, password)
  const loginOld = await login(nameA, password)
  check(
    "Connexion avec le nouveau nom → 200, avec l'ancien → 401",
    loginNew.status === 200 && loginOld.status === 401
  )

  const same = await putAccount('profile', validProfile())
  check('Réenregistrer son propre nom ne pose pas de conflit → 200', same.status === 200)

  // ----- Champs en trop -----
  const spoof = await putAccount(
    'profile',
    validProfile({ id: B.id, password_hash: 'x', avatarUrl: 'x', theme: 'mint', username: renamedA })
  )
  const row = db.prepare('SELECT theme, password_hash FROM users WHERE id = ?').get(A.id)
  const bMe = await me(B.cookie)
  check(
    'Champs en trop (id, password_hash, theme...) ignorés',
    spoof.status === 200 &&
      spoof.data?.user?.id === A.id &&
      row.theme === 'pink' &&
      row.password_hash.startsWith('$2') &&
      bMe?.username === nameB
  )

  // ----- Thème -----
  const theme = await putAccount('theme', { theme: 'lavender' })
  check('Thème valide → 200', theme.status === 200 && theme.data?.user?.theme === 'lavender')
  check("Le thème est enregistré dans le compte (/me)", (await me())?.theme === 'lavender')

  const badTheme = await putAccount('theme', { theme: 'blue' })
  const weirdTheme = await putAccount('theme', { theme: 123 })
  check('Thème inconnu ou invalide → 400', badTheme.status === 400 && weirdTheme.status === 400)
  check('Le thème de B est inchangé', (await me(B.cookie))?.theme === 'pink')

  // ----- Mot de passe -----
  const hashBefore = () => db.prepare('SELECT password_hash FROM users WHERE id = ?').get(A.id).password_hash
  const oldHash = hashBefore()

  const wrong = await putAccount('password', { currentPassword: 'Wrong-pass1', newPassword })
  check(
    'Mauvais mot de passe actuel → 400 (et non 401), sous le bon champ',
    wrong.status === 400 && Boolean(wrong.data?.fields?.currentPassword)
  )
  check('Se tromper de mot de passe ne déconnecte pas', (await call('/api/auth/me', { cookie: A.cookie })).status === 200)

  const badPasswords = [
    ['Nouveau mot de passe trop court', { currentPassword: password, newPassword: 'abc' }, 'newPassword'],
    ['Nouveau mot de passe sans chiffre', { currentPassword: password, newPassword: 'abcdefghij' }, 'newPassword'],
    ['Nouveau mot de passe de plus de 72 octets', { currentPassword: password, newPassword: `a1${'x'.repeat(71)}` }, 'newPassword'],
    ["Nouveau mot de passe identique à l'actuel", { currentPassword: password, newPassword: password }, 'newPassword'],
    ['Mot de passe actuel manquant', { newPassword }, 'currentPassword'],
    ["Mots de passe qui ne sont pas du texte", { currentPassword: 123, newPassword: ['x'] }, 'currentPassword'],
  ]

  for (const [name, body, field] of badPasswords) {
    const res = await putAccount('password', body)
    check(`Refusé → 400 : ${name}`, res.status === 400 && Boolean(res.data?.fields?.[field]))
  }
  check('Aucun refus n\'a modifié le mot de passe', hashBefore() === oldHash)

  const changed = await putAccount('password', { currentPassword: password, newPassword })
  check('Changement de mot de passe → 200', changed.status === 200)
  check(
    'Le hachage a changé, reste un hachage bcrypt, ne contient pas le mot de passe',
    hashBefore() !== oldHash && hashBefore().startsWith('$2') && !hashBefore().includes(newPassword)
  )

  const oldLogin = await login(renamedA, password)
  const newLogin = await login(renamedA, newPassword)
  check(
    "Connexion avec l'ancien mot de passe → 401, avec le nouveau → 200",
    oldLogin.status === 401 && newLogin.status === 200
  )

  // ----- Avatar : envois refusés -----
  const beforeAvatar = filesOnDisk().length
  const sendAvatar = (options = {}, cookie = A.cookie) =>
    callForm('/api/account/avatar', { form: avatarForm(options), cookie })

  const refusedAvatars = [
    ['Aucun fichier', { file: null }],
    ['Fichier texte déguisé en image (type annoncé : image/png)', { file: FAKE }],
    ['Fichier SVG (peut contenir du code)', { file: SVG, type: 'image/svg+xml', filename: 'me.svg' }],
    ['Mauvais nom de champ (photo au lieu de avatar)', { field: 'photo' }],
  ]

  for (const [name, options] of refusedAvatars) {
    const res = await sendAvatar(options)
    check(`Refusé → 400 : ${name}`, res.status === 400 && Boolean(res.data?.fields?.avatar))
  }

  const big = await sendAvatar({ file: Buffer.concat([PNG, Buffer.alloc(2 * 1024 * 1024)]) })
  check('Avatar de plus de 2 Mo → 413', big.status === 413)
  check('Aucun fichier laissé sur le disque après ces refus', filesOnDisk().length === beforeAvatar)

  // ----- Avatar : envoi valide -----
  const up = await sendAvatar()
  const avatarRow = () => db.prepare('SELECT avatar_path FROM users WHERE id = ?').get(A.id).avatar_path
  const firstAvatar = avatarRow()

  check(
    'Avatar valide → 200, avec une adresse protégée',
    up.status === 200 && /^\/api\/account\/avatar\?v=/.test(up.data?.user?.avatarUrl ?? '')
  )
  check(
    'La réponse ne révèle ni le nom ni le chemin du fichier',
    !JSON.stringify(up.data).includes('uploads') && !/[0-9a-f]{8}-[0-9a-f]{4}-/.test(JSON.stringify(up.data))
  )
  check(
    'Le fichier porte un nom aléatoire et se trouve dans uploads',
    /^[0-9a-f-]{36}\.png$/.test(firstAvatar ?? '') && filesOnDisk().length === beforeAvatar + 1
  )

  const shown = await fetchBytes('/api/account/avatar', { cookie: A.cookie })
  check(
    "A affiche son avatar → 200, image/png, octets identiques à ceux envoyés",
    shown.status === 200 &&
      shown.headers.get('content-type')?.startsWith('image/png') &&
      shown.buffer.equals(PNG)
  )
  check('L\'avatar est servi avec nosniff', shown.headers.get('x-content-type-options') === 'nosniff')

  const bAvatar = await fetchBytes('/api/account/avatar', { cookie: B.cookie })
  check("B ne reçoit pas l'avatar de A → 404", bAvatar.status === 404 && !bAvatar.buffer.equals(PNG))

  // ----- Avatar : remplacement et suppression -----
  const replaced = await sendAvatar({ file: JPEG, type: 'image/jpeg', filename: 'me.jpg' })
  check(
    "Remplacer l'avatar : l'ancien fichier disparaît du disque, le nouveau est en .jpg",
    replaced.status === 200 &&
      avatarRow().endsWith('.jpg') &&
      !fs.existsSync(path.join(UPLOAD_DIR, firstAvatar)) &&
      filesOnDisk().length === beforeAvatar + 1
  )

  const removed = await call('/api/account/avatar', { method: 'DELETE', cookie: A.cookie })
  const afterRemove = await fetchBytes('/api/account/avatar', { cookie: A.cookie })
  check(
    "Retirer l'avatar → 200, plus d'adresse, fichier supprimé, affichage → 404",
    removed.status === 200 &&
      removed.data?.user?.avatarUrl === null &&
      filesOnDisk().length === beforeAvatar &&
      afterRemove.status === 404
  )

  const removedAgain = await call('/api/account/avatar', { method: 'DELETE', cookie: A.cookie })
  check('Retirer deux fois ne plante pas → 200', removedAgain.status === 200)

  // On remet un avatar : il sera supprimé avec le compte, plus bas
  await sendAvatar()

  // ----- Des données à exporter -----
  const entry = await post('/api/entries', {
    title: 'Export me',
    date: shift(today, -1),
    mood: 'happy',
    category: 'Daily life',
    tags: ['sea'],
    content: ENTRY_TEXT,
    isDraft: false,
  })
  check('Entrée créée pour l\'export', entry.status === 201)

  await post(
    '/api/entries',
    { title: 'B entry', date: shift(today, -1), category: 'Daily life', content: B_TEXT, tags: [] },
    B.cookie
  )

  await call(`/api/moods/${today}`, { method: 'PUT', body: { mood: 'happy', note: 'ok' }, cookie: A.cookie })

  const album = await post('/api/albums', { name: 'Sea' })
  const memory = await callForm('/api/memories', { form: memoryForm(album.data?.album?.id), cookie: A.cookie })
  check('Album et souvenir avec photo créés', album.status === 201 && memory.status === 201)

  const lockedLetter = await post('/api/letters', { title: 'Locked', body: LOCKED_TEXT, openOn: shift(today, 30) })
  const readyLetter = await post('/api/letters', { title: 'Ready', body: READY_TEXT, openOn: shift(today, 1) })
  const openedLetter = await post('/api/letters', { title: 'Opened', body: OPENED_TEXT, openOn: shift(today, 1) })

  // On "avance le temps" : une lettre devient prête, une autre est déjà ouverte
  db.prepare('UPDATE future_letters SET written_on = ?, open_on = ? WHERE id = ?').run(
    shift(today, -5),
    today,
    readyLetter.data.letter.id
  )
  db.prepare('UPDATE future_letters SET written_on = ?, open_on = ?, opened_at = ? WHERE id = ?').run(
    shift(today, -5),
    shift(today, -2),
    today,
    openedLetter.data.letter.id
  )
  check('Trois lettres créées', lockedLetter.status === 201)

  // ----- Export -----
  const raw = await fetchBytes('/api/account/export', { cookie: A.cookie })
  const text = raw.buffer.toString('utf8')
  const exported = JSON.parse(text)
  const byTitle = (title) => exported.letters.find((letter) => letter.title === title)

  check(
    "L'export répond 200 et se télécharge comme un fichier",
    raw.status === 200 && raw.headers.get('content-disposition')?.includes('attachment')
  )
  check(
    "L'export contient le texte complet de l'entrée et ses tags",
    exported.entries.some((e) => e.content === ENTRY_TEXT && e.tags.includes('sea'))
  )
  check(
    "L'export contient l'humeur, l'album et le souvenir (sans l'adresse de la photo)",
    exported.moods.length === 1 &&
      exported.albums.length === 1 &&
      exported.memories.length === 1 &&
      !text.includes('imageUrl')
  )
  check("Une lettre ouverte est exportée avec son texte", byTitle('Opened')?.body === OPENED_TEXT)
  check(
    "Les lettres scellées ou prêtes mais pas ouvertes ont un texte null",
    byTitle('Locked')?.body === null && byTitle('Ready')?.body === null
  )
  check(
    "Les textes secrets ne sont nulle part dans l'export",
    !text.includes(LOCKED_TEXT) && !text.includes(READY_TEXT)
  )
  check("L'export ne contient aucune donnée de B", !text.includes(B_TEXT) && !text.includes(nameB))
  check(
    "L'export ne contient ni hachage ni mot de passe",
    !text.includes('$2b$') && !text.toLowerCase().includes('password')
  )

  // ----- Suppression du compte -----
  check(
    'Avant la suppression : la photo du souvenir et l\'avatar sont sur le disque',
    filesOnDisk().length === startFiles + 2
  )

  const noPassword = await post('/api/account/delete', {})
  const wrongPassword = await post('/api/account/delete', { password: 'Wrong-pass1' })
  check(
    'Suppression sans mot de passe ou avec un mauvais mot de passe → 400',
    noPassword.status === 400 && wrongPassword.status === 400 && Boolean(wrongPassword.data?.fields?.password)
  )
  check('Le compte existe toujours après ces refus', (await call('/api/auth/me', { cookie: A.cookie })).status === 200)

  const deleted = await post('/api/account/delete', { password: newPassword })
  check(
    'Suppression avec le bon mot de passe → 204, cookie effacé',
    deleted.status === 204 && deleted.setCookie.some((cookie) => cookie.startsWith('la_token=;'))
  )

  const afterMe = await call('/api/auth/me', { cookie: A.cookie })
  const afterLogin = await login(renamedA, newPassword)
  check('Après la suppression : l\'ancien cookie et la connexion → 401', afterMe.status === 401 && afterLogin.status === 401)

  const left = db
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM users WHERE id = ?) +
         (SELECT COUNT(*) FROM diary_entries WHERE user_id = ?) +
         (SELECT COUNT(*) FROM tags WHERE user_id = ?) +
         (SELECT COUNT(*) FROM moods WHERE user_id = ?) +
         (SELECT COUNT(*) FROM memories WHERE user_id = ?) +
         (SELECT COUNT(*) FROM memory_albums WHERE user_id = ?) +
         (SELECT COUNT(*) FROM future_letters WHERE user_id = ?) AS n`
    )
    .get(...Array(7).fill(A.id)).n
  check('Toutes les données du compte sont supprimées de la base', left === 0)
  check('Les photos et l\'avatar sont supprimés du disque', filesOnDisk().length === startFiles)

  const bEntries = await call('/api/entries', { cookie: B.cookie })
  check('Le compte de B est intact', bEntries.status === 200 && bEntries.data?.entries?.length === 1)
}

try {
  await run()
} catch (error) {
  console.log('\n❌ Le test a planté. Le serveur tourne-t-il ? (npm run dev dans un autre terminal)')
  console.log(error.cause?.code ?? error.message)
  fail()
} finally {
  cleanup()
  db.close()
}

process.exit(summary() ? 0 : 1)
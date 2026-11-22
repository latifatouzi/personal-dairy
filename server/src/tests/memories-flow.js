import fs from 'node:fs'
import path from 'node:path'
import db from '../config/database.js'
import { UPLOAD_DIR } from '../config/uploads.js'
import { todayISO } from '../utils/dates.js'
import { call, callForm, fetchBytes, createChecker, registerUser } from './helpers.js'

const KEEP = process.argv.includes('--keep')
const { check, fail, summary } = createChecker()

const stamp = Date.now().toString(36)
const nameA = `pa_${stamp}`
const nameB = `pb_${stamp}`
const password = 'Passw0rd-test'

const today = todayISO()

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
const GIF = Buffer.concat([Buffer.from('GIF89a'), Buffer.alloc(32)])
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), Buffer.alloc(32)])
const FAKE = Buffer.from('<script>alert("hacked")</script>')
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')

const filesOnDisk = () => fs.readdirSync(UPLOAD_DIR)

function memoryFields(overrides = {}) {
  return {
    caption: 'Sunny walk',
    date: shift(today, -1),
    tags: JSON.stringify(['Sea', '#walk', 'sea']),
    ...overrides,
  }
}

// Construit l'envoi multipart. file: null = pas de photo.
function photoForm({ file = PNG, filename = 'photo.png', type = 'image/png', field = 'photo', fields = {} } = {}) {
  const form = new FormData()
  for (const [key, value] of Object.entries(fields)) form.append(key, value)
  if (file) form.append(field, new Blob([file], { type }), filename)
  return form
}

// Supprime les photos puis les utilisatrices (la base ne supprime pas les fichiers toute seule)
function cleanup() {
  const rows = db
    .prepare(
      `SELECT m.image_path FROM memories m
       JOIN users u ON u.id = m.user_id
       WHERE u.username IN (?, ?)`
    )
    .all(nameA, nameB)

  for (const row of rows) fs.rmSync(path.join(UPLOAD_DIR, row.image_path), { force: true })
  db.prepare('DELETE FROM users WHERE username IN (?, ?)').run(nameA, nameB)
}

async function run() {
  const startFiles = filesOnDisk().length

  const health = await call('/api/health')
  check('Le serveur répond', health.status === 200)

  const A = await registerUser(nameA, password)
  const B = await registerUser(nameB, password)
  check('Deux utilisatrices créées et connectées', Boolean(A.cookie && B.cookie))

  const upload = (options = {}, cookie = A.cookie) =>
    callForm('/api/memories', { form: photoForm(options), cookie })
  const listMemories = async (query = '', cookie = A.cookie) =>
    (await call(`/api/memories${query}`, { cookie })).data?.memories ?? []
  const listAlbums = async (cookie = A.cookie) =>
    (await call('/api/albums', { cookie })).data?.albums ?? []

  // ----- Sans connexion -----
  const anonList = await call('/api/memories')
  const anonAlbums = await call('/api/albums')
  const anonUpload = await callForm('/api/memories', {
    form: photoForm({ fields: memoryFields() }),
  })
  check(
    'Sans connexion : souvenirs, albums et envoi de photo → 401',
    anonList.status === 401 && anonAlbums.status === 401 && anonUpload.status === 401
  )
  check('Un envoi anonyme ne laisse aucun fichier', filesOnDisk().length === startFiles)

  // ----- Albums -----
  const album = await call('/api/albums', { method: 'POST', body: { name: '  Summer  ' }, cookie: A.cookie })
  const albumId = album.data?.album?.id
  check(
    'Créer un album → 201 (nom nettoyé, emoji choisi par le serveur, 0 souvenir)',
    album.status === 201 &&
      album.data?.album?.name === 'Summer' &&
      Boolean(album.data?.album?.emoji) &&
      album.data?.album?.memoryCount === 0
  )

  const dup = await call('/api/albums', { method: 'POST', body: { name: 'SUMMER' }, cookie: A.cookie })
  check('Nom déjà pris (même en majuscules) → 409', dup.status === 409)

  for (const [label, value] of [
    ['Nom vide', ''],
    ['Nom fait d\'espaces', '   '],
    ['Nom de plus de 30 caractères', 'x'.repeat(31)],
    ["Nom qui n'est pas du texte", 123],
  ]) {
    const res = await call('/api/albums', { method: 'POST', body: { name: value }, cookie: A.cookie })
    check(`Refusé → 400 : ${label}`, res.status === 400 && Boolean(res.data?.fields))
  }

  const bAlbum = await call('/api/albums', { method: 'POST', body: { name: 'Summer' }, cookie: B.cookie })
  const bAlbumId = bAlbum.data?.album?.id
  check('B peut avoir un album du même nom que A → 201', bAlbum.status === 201)

  const bAlbums = await listAlbums(B.cookie)
  check('B ne voit que son propre album', bAlbums.length === 1 && bAlbums[0].id === bAlbumId)

  const renamed = await call(`/api/albums/${albumId}`, { method: 'PUT', body: { name: 'Summer 2026' }, cookie: A.cookie })
  check('Renommer un album → 200', renamed.status === 200 && renamed.data?.album?.name === 'Summer 2026')

  const bRename = await call(`/api/albums/${albumId}`, { method: 'PUT', body: { name: 'Hacked' }, cookie: B.cookie })
  const stillNamed = (await listAlbums()).find((item) => item.id === albumId)
  check("B ne peut pas renommer l'album de A → 404, nom inchangé", bRename.status === 404 && stillNamed?.name === 'Summer 2026')

  const second = await call('/api/albums', { method: 'POST', body: { name: 'Autumn' }, cookie: A.cookie })
  const secondId = second.data?.album?.id
  const clash = await call(`/api/albums/${secondId}`, { method: 'PUT', body: { name: 'summer 2026' }, cookie: A.cookie })
  check('Renommer vers un nom déjà pris → 409', clash.status === 409)

  // ----- Ajouter un souvenir avec photo -----
  const before = filesOnDisk().length
  const up = await upload({
    filename: '../../evil.png',
    fields: memoryFields({ albumId: String(albumId) }),
  })
  const M1 = up.data?.memory
  check(
    'Photo valide → 201 (légende, date, tags nettoyés, album)',
    up.status === 201 &&
      M1?.caption === 'Sunny walk' &&
      JSON.stringify(M1?.tags) === JSON.stringify(['sea', 'walk']) &&
      M1?.albumId === albumId
  )
  check(
    'La réponse ne révèle pas le chemin du fichier sur le serveur',
    M1?.imageUrl === `/api/memories/${M1?.id}/image` &&
      !JSON.stringify(up.data).includes('uploads') &&
      !JSON.stringify(up.data).includes('image_path')
  )

  const row = db.prepare('SELECT image_path FROM memories WHERE id = ?').get(M1?.id)
  check(
    "Le fichier porte un nom aléatoire, pas le nom envoyé, et se trouve dans le dossier uploads",
    /^[0-9a-f-]{36}\.png$/.test(row?.image_path ?? '') &&
      fs.existsSync(path.join(UPLOAD_DIR, row.image_path)) &&
      filesOnDisk().length === before + 1
  )
  check(
    'Le nom piégé "../../evil.png" n\'a rien écrit en dehors du dossier',
    !fs.existsSync(path.join(UPLOAD_DIR, '..', '..', 'evil.png')) &&
      !filesOnDisk().some((name) => name.includes('evil'))
  )

  const counted = (await listAlbums()).find((item) => item.id === albumId)
  check("Le compteur de l'album passe à 1", counted?.memoryCount === 1)

  // ----- Afficher la photo -----
  const img = await fetchBytes(`/api/memories/${M1.id}/image`, { cookie: A.cookie })
  check(
    'A affiche sa photo → 200, type image/png, octets identiques à ceux envoyés',
    img.status === 200 &&
      img.headers.get('content-type')?.startsWith('image/png') &&
      img.buffer.equals(PNG)
  )
  check('La photo est servie avec nosniff', img.headers.get('x-content-type-options') === 'nosniff')

  const anonImg = await fetchBytes(`/api/memories/${M1.id}/image`)
  const bImg = await fetchBytes(`/api/memories/${M1.id}/image`, { cookie: B.cookie })
  check('Photo sans connexion → 401', anonImg.status === 401)
  check('Photo de A demandée par B → 404 (et aucun octet de la photo)', bImg.status === 404 && !bImg.buffer.equals(PNG))

  // ----- Envois refusés -----
  const afterFirst = filesOnDisk().length

  const refused = [
    ['Aucune photo', { file: null, fields: memoryFields() }],
    ['Fichier texte déguisé en image (type annoncé : image/png)', { file: FAKE, fields: memoryFields() }],
    ['Fichier HTML nommé cute.png', { file: FAKE, filename: 'cute.png', fields: memoryFields() }],
    ['Fichier SVG (peut contenir du code)', { file: SVG, type: 'image/svg+xml', filename: 'x.svg', fields: memoryFields() }],
    ['Mauvais nom de champ (file au lieu de photo)', { field: 'file', fields: memoryFields() }],
    ['Date dans le futur', { fields: memoryFields({ date: shift(today, 1) }) }],
    ['Date impossible (31 février)', { fields: memoryFields({ date: '2026-02-31' }) }],
    ['Légende de plus de 60 caractères', { fields: memoryFields({ caption: 'x'.repeat(61) }) }],
    ["Tags qui ne sont pas du JSON", { fields: memoryFields({ tags: 'not json' }) }],
    ['Plus de 8 tags', { fields: memoryFields({ tags: JSON.stringify(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i']) }) }],
    ["Album d'une autre utilisatrice", { fields: memoryFields({ albumId: String(bAlbumId) }) }],
    ['Album inexistant', { fields: memoryFields({ albumId: '99999999' }) }],
    ['Album invalide (abc)', { fields: memoryFields({ albumId: 'abc' }) }],
  ]

  for (const [name, options] of refused) {
    const res = await upload(options)
    check(`Refusé → 400 : ${name}`, res.status === 400 && Boolean(res.data?.fields))
  }
  check('Aucun fichier laissé sur le disque après tous ces refus', filesOnDisk().length === afterFirst)

  const big = Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)])
  const bigRes = await upload({ file: big, fields: memoryFields() })
  check(
    'Photo de plus de 5 Mo → 413, rien n\'est écrit',
    bigRes.status === 413 && filesOnDisk().length === afterFirst
  )

  // ----- Autres formats acceptés -----
  const formats = [
    ['JPEG', JPEG, 'image/jpeg', 'jpg', -2],
    ['WebP', WEBP, 'image/webp', 'webp', -3],
    ['GIF', GIF, 'image/gif', 'gif', -4],
  ]
  const extraIds = []

  for (const [label, file, type, ext, days] of formats) {
    const res = await upload({
      file,
      type,
      filename: `photo.${ext}`,
      fields: memoryFields({ caption: label, date: shift(today, days), tags: '[]' }),
    })
    const stored = db.prepare('SELECT image_path FROM memories WHERE id = ?').get(res.data?.memory?.id)
    extraIds.push(res.data?.memory?.id)
    check(`${label} accepté → 201, enregistré en .${ext}`, res.status === 201 && stored?.image_path?.endsWith(`.${ext}`))
  }

  // ----- Liste et filtres -----
  const all = await listMemories()
  check(
    'Liste : 4 souvenirs, du plus récent au plus ancien',
    all.length === 4 &&
      JSON.stringify(all.map((item) => item.date)) ===
        JSON.stringify([shift(today, -1), shift(today, -2), shift(today, -3), shift(today, -4)])
  )
  check('Filtre ?album= : 1 souvenir', (await listMemories(`?album=${albumId}`)).length === 1)
  check('Filtre ?album=none : 3 souvenirs sans album', (await listMemories('?album=none')).length === 3)

  const badFilter = await call('/api/memories?album=abc', { cookie: A.cookie })
  check('Filtre invalide → 400', badFilter.status === 400)
  check('B ne voit aucun souvenir de A', (await listMemories('', B.cookie)).length === 0)

  // ----- Modifier -----
  const put = (id, body, cookie = A.cookie) =>
    call(`/api/memories/${id}`, { method: 'PUT', body, cookie })

  const updated = await put(M1.id, {
    caption: 'Changed',
    date: shift(today, -5),
    tags: ['a', 'b'],
    albumId: null,
  })
  check(
    'Modification → 200 (légende, date, tags, retrait de l\'album)',
    updated.status === 200 &&
      updated.data?.memory?.caption === 'Changed' &&
      updated.data?.memory?.date === shift(today, -5) &&
      updated.data?.memory?.albumId === null &&
      JSON.stringify(updated.data?.memory?.tags) === JSON.stringify(['a', 'b'])
  )

  const bPut = await put(M1.id, { caption: 'Hacked', date: shift(today, -1) }, B.cookie)
  check("B ne peut pas modifier le souvenir de A → 404", bPut.status === 404)

  const badPut = await put(M1.id, { caption: 'x', date: shift(today, 1) })
  check('Modification invalide (date future) → 400', badPut.status === 400)

  const otherAlbum = await put(M1.id, { caption: 'x', date: shift(today, -1), albumId: bAlbumId })
  check("Ranger un souvenir dans l'album de B → 400", otherAlbum.status === 400)

  const stillShown = await fetchBytes(`/api/memories/${M1.id}/image`, { cookie: A.cookie })
  check('La photo est inchangée après modification', stillShown.status === 200 && stillShown.buffer.equals(PNG))

  // ----- Supprimer un souvenir -----
  const bDel = await call(`/api/memories/${M1.id}`, { method: 'DELETE', cookie: B.cookie })
  check(
    "B ne peut pas supprimer le souvenir de A → 404, la photo existe toujours",
    bDel.status === 404 && fs.existsSync(path.join(UPLOAD_DIR, row.image_path))
  )

  const del = await call(`/api/memories/${M1.id}`, { method: 'DELETE', cookie: A.cookie })
  check(
    'Suppression → 204 et le fichier est supprimé du disque',
    del.status === 204 && !fs.existsSync(path.join(UPLOAD_DIR, row.image_path))
  )

  const gone = await fetchBytes(`/api/memories/${M1.id}/image`, { cookie: A.cookie })
  const delAgain = await call(`/api/memories/${M1.id}`, { method: 'DELETE', cookie: A.cookie })
  check('Photo supprimée → 404 ; supprimer deux fois → 404', gone.status === 404 && delAgain.status === 404)

  const weird = await call('/api/memories/abc', { cookie: A.cookie })
  check('Identifiant invalide → 404', weird.status === 404)

  // ----- Supprimer un album -----
  const inAlbum = await upload({ fields: memoryFields({ albumId: String(albumId), tags: '[]' }) })
  const keptId = inAlbum.data?.memory?.id

  const bDelAlbum = await call(`/api/albums/${albumId}`, { method: 'DELETE', cookie: B.cookie })
  check("B ne peut pas supprimer l'album de A → 404", bDelAlbum.status === 404)

  const delAlbum = await call(`/api/albums/${albumId}`, { method: 'DELETE', cookie: A.cookie })
  const survivor = (await listMemories()).find((item) => item.id === keptId)
  check(
    "Supprimer un album → 204 : ses souvenirs restent, devenus 'sans album'",
    delAlbum.status === 204 && survivor?.albumId === null
  )
  check("L'album de B n'est pas touché", (await listAlbums(B.cookie)).length === 1)

  // ----- Nettoyage : les fichiers d'abord, puis les utilisatrices -----
  if (!KEEP) {
    cleanup()
    const left = db
      .prepare(
        `SELECT
           (SELECT COUNT(*) FROM memories WHERE user_id IN (?, ?)) +
           (SELECT COUNT(*) FROM memory_albums WHERE user_id IN (?, ?)) AS n`
      )
      .get(A.id, B.id, A.id, B.id).n
    check('Supprimer les utilisatrices supprime aussi leurs souvenirs et albums', left === 0)
    check('Aucune photo orpheline sur le disque après le nettoyage', filesOnDisk().length === startFiles)
  }

  void extraIds
}

try {
  await run()
} catch (error) {
  console.log('\n❌ Le test a planté. Le serveur tourne-t-il ? (npm run dev dans un autre terminal)')
  console.log(error.cause?.code ?? error.message)
  fail()
} finally {
  if (KEEP) {
    console.log(`\nUtilisatrices de test conservées : ${nameA} et ${nameB}`)
    console.log('Leurs photos sont dans server/uploads : supprime-les aussi à la main.')
    console.log("Base : DELETE FROM users WHERE username LIKE 'pa\\_%' ESCAPE '\\' OR username LIKE 'pb\\_%' ESCAPE '\\';")
  } else {
    cleanup()
  }
  db.close()
}

process.exit(summary() ? 0 : 1)
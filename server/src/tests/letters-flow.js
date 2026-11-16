import db from '../config/database.js'
import { todayISO } from '../utils/dates.js'
import { call, createChecker, registerUser } from './helpers.js'

const KEEP = process.argv.includes('--keep')
const { check, fail, summary } = createChecker()

const stamp = Date.now().toString(36)
const nameA = `la_${stamp}`
const nameB = `lb_${stamp}`
const password = 'Passw0rd-test'

// Des textes uniques qu'on cherchera dans les réponses : ils ne doivent apparaître que quand c'est permis
const SECRET = `SECRET-${stamp}`
const READY_TEXT = `READY-${stamp}`

const today = todayISO()

function shift(iso, days) {
  const date = new Date(`${iso}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function letterBody(overrides = {}) {
  return {
    title: 'To me at 21',
    body: `Hello future me. ${SECRET}`,
    openOn: shift(today, 30),
    ...overrides,
  }
}

// Simule "le jour J est arrivé" : la date d'ouverture devient aujourd'hui
function makeReady(id) {
  db.prepare('UPDATE future_letters SET written_on = ?, open_on = ? WHERE id = ?').run(
    shift(today, -60),
    today,
    id
  )
}

const hasBody = (letter) => Object.hasOwn(letter, 'body')
const count = (letters, status) => letters.filter((letter) => letter.status === status).length
const openedAt = (id) => db.prepare('SELECT opened_at FROM future_letters WHERE id = ?').get(id).opened_at

async function run() {
  const health = await call('/api/health')
  check('Le serveur répond', health.status === 200)

  const A = await registerUser(nameA, password)
  const B = await registerUser(nameB, password)
  check('Deux utilisatrices créées et connectées', Boolean(A.cookie && B.cookie))

  const send = (body, cookie = A.cookie) => call('/api/letters', { method: 'POST', body, cookie })
  const get = (id, cookie = A.cookie) => call(`/api/letters/${id}`, { cookie })
  const open = (id, cookie = A.cookie) =>
    call(`/api/letters/${id}/open`, { method: 'POST', cookie })
  const list = async (cookie = A.cookie) =>
    (await call('/api/letters', { cookie })).data?.letters ?? []

  // ----- Sans connexion -----
  const anonList = await call('/api/letters')
  const anonCreate = await call('/api/letters', { method: 'POST', body: letterBody() })
  check('Sans connexion : lister et écrire → 401', anonList.status === 401 && anonCreate.status === 401)

  // ----- Données invalides : toutes doivent être refusées -----
  const invalidCases = [
    ['Texte vide', { body: '   ' }],
    ["Texte qui n'est pas du texte", { body: 123 }],
    ['Texte de plus de 5000 caractères', { body: 'a'.repeat(5001) }],
    ['Titre de plus de 60 caractères', { title: 'x'.repeat(61) }],
    ["Ouverture aujourd'hui (doit être dans le futur)", { openOn: today }],
    ['Ouverture dans le passé', { openOn: shift(today, -1) }],
    ['Date impossible (31 février)', { openOn: '2027-02-31' }],
    ['Ouverture à plus de 50 ans', { openOn: shift(today, 365 * 51) }],
    ["Date qui n'est pas du texte", { openOn: 20270101 }],
    ["Date d'ouverture manquante", { openOn: undefined }],
  ]

  for (const [name, overrides] of invalidCases) {
    const res = await send(letterBody(overrides))
    check(`Refusé → 400 : ${name}`, res.status === 400 && Boolean(res.data?.fields))
  }

  const broken = await call('/api/letters', { method: 'POST', cookie: A.cookie, rawBody: '{"title": ' })
  check('JSON cassé → 400 (pas de plantage)', broken.status === 400)

  // ----- Écrire des lettres -----
  const created = await send(letterBody())
  const L1 = created.data?.letter?.id
  check(
    "Lettre valide → 201, verrouillée, écrite aujourd'hui, jamais ouverte",
    created.status === 201 &&
      created.data?.letter?.status === 'locked' &&
      created.data?.letter?.writtenOn === today &&
      created.data?.letter?.openedAt === null
  )
  check(
    'La réponse de création ne contient pas le texte de la lettre',
    !JSON.stringify(created.data).includes(SECRET)
  )

  const spoof = await send(
    letterBody({
      title: 'Sneaky',
      openOn: shift(today, 60),
      writtenOn: '2020-01-01',
      openedAt: '2020-01-01',
      status: 'opened',
      user_id: B.id,
    })
  )
  const L2 = spoof.data?.letter?.id
  check(
    'Champs en trop (writtenOn, openedAt, status, user_id) ignorés',
    spoof.status === 201 &&
      spoof.data?.letter?.writtenOn === today &&
      spoof.data?.letter?.openedAt === null &&
      spoof.data?.letter?.status === 'locked'
  )

  const withDefault = await send(letterBody({ title: '   ', openOn: shift(today, 1) }))
  const L3 = withDefault.data?.letter?.id
  check(
    'Titre vide → titre par défaut ; ouverture demain → encore verrouillée',
    withDefault.data?.letter?.title === 'A letter to future me' &&
      withDefault.data?.letter?.status === 'locked'
  )

  // Deux lettres dont le jour J "est arrivé"
  const L4 = (await send(letterBody({ title: 'Ready one', body: READY_TEXT, openOn: shift(today, 1) }))).data?.letter?.id
  const L5 = (await send(letterBody({ title: 'Ready two', body: `${READY_TEXT}-2`, openOn: shift(today, 1) }))).data?.letter?.id
  makeReady(L4)
  makeReady(L5)

  // ----- La liste -----
  const all = await list()
  check('Liste : 5 lettres', all.length === 5)
  check(
    'La liste ne contient jamais le texte des lettres',
    !all.some(hasBody) &&
      !JSON.stringify(all).includes(SECRET) &&
      !JSON.stringify(all).includes(READY_TEXT)
  )
  check('Statuts : 3 verrouillées, 2 prêtes à ouvrir', count(all, 'locked') === 3 && count(all, 'ready') === 2)

  // ----- Lettre verrouillée -----
  const lockedGet = await get(L1)
  check(
    'Lire une lettre verrouillée → 200 mais sans texte',
    lockedGet.status === 200 &&
      lockedGet.data?.letter?.status === 'locked' &&
      !hasBody(lockedGet.data.letter) &&
      !JSON.stringify(lockedGet.data).includes(SECRET)
  )

  const lockedOpen = await open(L1)
  check(
    "Ouvrir une lettre verrouillée → 403, sans texte, et rien n'est enregistré",
    lockedOpen.status === 403 &&
      !JSON.stringify(lockedOpen.data).includes(SECRET) &&
      openedAt(L1) === null
  )

  // ----- Lettre prête, puis ouverte -----
  const readyGet = await get(L4)
  check(
    "Lettre prête mais pas ouverte : pas de texte tant que le sceau n'est pas brisé",
    readyGet.status === 200 &&
      readyGet.data?.letter?.status === 'ready' &&
      !hasBody(readyGet.data.letter) &&
      !JSON.stringify(readyGet.data).includes(READY_TEXT)
  )

  const opened = await open(L4)
  check(
    "Briser le sceau → 200, texte envoyé, ouverte aujourd'hui",
    opened.status === 200 &&
      opened.data?.letter?.status === 'opened' &&
      opened.data.letter.body === READY_TEXT &&
      opened.data.letter.openedAt === today
  )

  db.prepare('UPDATE future_letters SET opened_at = ? WHERE id = ?').run('2026-01-01', L4)
  const again = await open(L4)
  check("Rouvrir ne change pas la date d'ouverture d'origine", again.status === 200 && again.data?.letter?.openedAt === '2026-01-01')

  const reread = await get(L4)
  check('Relire une lettre ouverte → texte présent', reread.data?.letter?.body === READY_TEXT)

  const after = await list()
  check(
    'Après ouverture, la liste ne contient toujours aucun texte (1 ouverte, 1 prête)',
    !after.some(hasBody) && count(after, 'opened') === 1 && count(after, 'ready') === 1
  )

  // ----- Isolation : B face aux lettres de A -----
  check('B ne voit aucune lettre de A', (await list(B.cookie)).length === 0)

  const bGet = await get(L1, B.cookie)
  check(
    'B ne peut pas lire une lettre de A → 404',
    bGet.status === 404 && !JSON.stringify(bGet.data).includes(SECRET)
  )

  const bOpen = await open(L5, B.cookie)
  check(
    "B ne peut pas ouvrir une lettre prête de A → 404, elle reste scellée",
    bOpen.status === 404 && openedAt(L5) === null
  )

  const bDelete = await call(`/api/letters/${L1}`, { method: 'DELETE', cookie: B.cookie })
  check(
    "B ne peut pas supprimer une lettre de A → 404, elle existe toujours",
    bDelete.status === 404 && (await get(L1)).status === 200
  )

  // ----- Pas de modification -----
  const edit = await call(`/api/letters/${L1}`, {
    method: 'PUT',
    cookie: A.cookie,
    body: { title: 'Edited' },
  })
  check('Une lettre scellée ne se modifie pas (PUT → 404)', edit.status === 404)

  // ----- Suppression -----
  const del = await call(`/api/letters/${L2}`, { method: 'DELETE', cookie: A.cookie })
  check('Supprimer une lettre, même verrouillée → 204', del.status === 204)

  const delAgain = await call(`/api/letters/${L2}`, { method: 'DELETE', cookie: A.cookie })
  check('Supprimer deux fois → 404', delAgain.status === 404)

  const weirdId = await get('abc')
  const unknownId = await get(99999999)
  check('Identifiant invalide ou inconnu → 404', weirdId.status === 404 && unknownId.status === 404)

  // ----- Cascade -----
  if (!KEEP) {
    db.prepare('DELETE FROM users WHERE id IN (?, ?)').run(A.id, B.id)
    const left = db
      .prepare('SELECT COUNT(*) AS n FROM future_letters WHERE user_id IN (?, ?)')
      .get(A.id, B.id).n
    check('Supprimer les utilisatrices supprime aussi leurs lettres', left === 0)
  }

  void L3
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
    console.log("Supprime-les ensuite avec : DELETE FROM users WHERE username LIKE 'la\\_%' ESCAPE '\\' OR username LIKE 'lb\\_%' ESCAPE '\\';")
  } else {
    db.prepare('DELETE FROM users WHERE username IN (?, ?)').run(nameA, nameB)
  }
  db.close()
}

process.exit(summary() ? 0 : 1)
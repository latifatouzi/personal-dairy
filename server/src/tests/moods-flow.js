import db from '../config/database.js'
import { todayISO } from '../utils/dates.js'
import { call, createChecker, registerUser } from './helpers.js'

const KEEP = process.argv.includes('--keep')
const { check, fail, summary } = createChecker()

const stamp = Date.now().toString(36)
const nameA = `ma_${stamp}`
const nameB = `mb_${stamp}`
const password = 'Passw0rd-test'

function shift(iso, days) {
  const date = new Date(`${iso}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

const today = todayISO()
const tomorrow = shift(today, 1)
const d1 = shift(today, -1)
const d3 = shift(today, -3)
const d5 = shift(today, -5)

async function run() {
  const health = await call('/api/health')
  check('Le serveur répond', health.status === 200)

  const A = await registerUser(nameA, password)
  const B = await registerUser(nameB, password)
  check('Deux utilisatrices créées et connectées', Boolean(A.cookie && B.cookie))

  const put = (date, body, cookie = A.cookie) =>
    call(`/api/moods/${date}`, { method: 'PUT', body, cookie })
  const list = async (query = '', cookie = A.cookie) =>
    (await call(`/api/moods${query}`, { cookie })).data?.moods ?? []

  // ----- Sans connexion -----
  const anonList = await call('/api/moods')
  const anonPut = await call(`/api/moods/${today}`, { method: 'PUT', body: { mood: 'happy' } })
  check('Sans connexion : lire et enregistrer → 401', anonList.status === 401 && anonPut.status === 401)

  // ----- Enregistrer, remplacer -----
  const first = await put(today, { mood: 'happy', note: 'First' })
  check("Enregistrer l'humeur du jour → 200", first.status === 200 && first.data?.mood?.mood === 'happy')

  const second = await put(today, { mood: 'loved', note: '  Changed  ' })
  check(
    "Enregistrer à nouveau le même jour remplace l'humeur (et nettoie la note)",
    second.status === 200 && second.data?.mood?.mood === 'loved' && second.data?.mood?.note === 'Changed'
  )

  const rows = db
    .prepare('SELECT COUNT(*) AS n FROM moods WHERE user_id = ? AND mood_date = ?')
    .get(A.id, today).n
  check('Une seule ligne pour ce jour (dans la liste et dans la base)', (await list()).length === 1 && rows === 1)

  // ----- Liste et périodes -----
  await put(d1, { mood: 'calm' })
  await put(d3, { mood: 'tired' })

  const all = await list()
  check(
    'Liste triée par date croissante',
    JSON.stringify(all.map((item) => item.date)) === JSON.stringify([d3, d1, today])
  )
  check('Période ?from= : 2 humeurs', (await list(`?from=${d1}`)).length === 2)
  check('Période ?to= : 2 humeurs', (await list(`?to=${d1}`)).length === 2)
  check('Période ?from=&to= : 1 humeur', (await list(`?from=${d1}&to=${d1}`)).length === 1)

  const badRange = await call('/api/moods?from=abc', { cookie: A.cookie })
  check('Période invalide → 400', badRange.status === 400)

  // ----- Données invalides : toutes doivent être refusées -----
  const invalidCases = [
    ['Date dans le futur', tomorrow, { mood: 'happy' }],
    ['Date impossible (31 février)', '2026-02-31', { mood: 'happy' }],
    ['Date trop ancienne', '1999-12-31', { mood: 'happy' }],
    ["Date qui n'est pas une date", 'abc', { mood: 'happy' }],
    ['Humeur inconnue', today, { mood: 'furious' }],
    ["Humeur qui n'est pas du texte", today, { mood: 123 }],
    ['Humeur manquante', today, {}],
    ['Note de plus de 140 caractères', today, { mood: 'happy', note: 'x'.repeat(141) }],
    ["Note qui n'est pas du texte", today, { mood: 'happy', note: ['oops'] }],
  ]

  for (const [name, date, body] of invalidCases) {
    const res = await put(date, body)
    check(`Refusé → 400 : ${name}`, res.status === 400 && Boolean(res.data?.fields))
  }

  const broken = await call(`/api/moods/${today}`, {
    method: 'PUT',
    cookie: A.cookie,
    rawBody: '{"mood": ',
  })
  check('JSON cassé → 400 (pas de plantage)', broken.status === 400)

  // ----- Champs en trop -----
  const spoof = await put(d5, { mood: 'sad', note: '', user_id: B.id, mood_date: '2020-01-01' })
  const aList = await list()
  check(
    'Champs en trop (user_id, mood_date) ignorés',
    spoof.status === 200 &&
      aList.length === 4 &&
      aList.some((item) => item.date === d5) &&
      !aList.some((item) => item.date === '2020-01-01')
  )
  check('B ne voit aucune humeur de A', (await list('', B.cookie)).length === 0)

  // ----- Isolation -----
  const bPut = await put(today, { mood: 'sad', note: 'B is sad' }, B.cookie)
  check(
    'B enregistre la même date que A sans conflit → 200',
    bPut.status === 200 && (await list('', B.cookie)).length === 1
  )

  const aToday = (await list()).find((item) => item.date === today)
  check("L'humeur de A n'a pas changé", aToday?.mood === 'loved')

  const bDelete = await call(`/api/moods/${today}`, { method: 'DELETE', cookie: B.cookie })
  check(
    "B supprime sa propre humeur → 204, celle de A reste",
    bDelete.status === 204 && (await list()).some((item) => item.date === today)
  )

  const bDeleteAgain = await call(`/api/moods/${today}`, { method: 'DELETE', cookie: B.cookie })
  check('B supprime deux fois → 404', bDeleteAgain.status === 404)

  // ----- Suppression -----
  const del = await call(`/api/moods/${d1}`, { method: 'DELETE', cookie: A.cookie })
  check('Suppression → 204', del.status === 204)

  const delAgain = await call(`/api/moods/${d1}`, { method: 'DELETE', cookie: A.cookie })
  check('Supprimer deux fois → 404', delAgain.status === 404)

  const weirdDate = await call('/api/moods/abc', { method: 'DELETE', cookie: A.cookie })
  check('Date invalide à la suppression → 404', weirdDate.status === 404)

  // ----- Cascade -----
  if (!KEEP) {
    db.prepare('DELETE FROM users WHERE id IN (?, ?)').run(A.id, B.id)
    const left = db
      .prepare('SELECT COUNT(*) AS n FROM moods WHERE user_id IN (?, ?)')
      .get(A.id, B.id).n
    check('Supprimer les utilisatrices supprime aussi leurs humeurs', left === 0)
  }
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
    console.log("Supprime-les ensuite avec : DELETE FROM users WHERE username LIKE 'ma\\_%' ESCAPE '\\' OR username LIKE 'mb\\_%' ESCAPE '\\';")
  } else {
    db.prepare('DELETE FROM users WHERE username IN (?, ?)').run(nameA, nameB)
  }
  db.close()
}

process.exit(summary() ? 0 : 1)
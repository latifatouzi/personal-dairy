import db from '../config/database.js'
import { call, createChecker, registerUser } from './helpers.js'

const KEEP = process.argv.includes('--keep')
const { check, fail, summary } = createChecker()

const stamp = Date.now().toString(36)
const nameA = `ta_${stamp}`
const nameB = `tb_${stamp}`
const password = 'Passw0rd-test'

function entryBody(overrides = {}) {
  return {
    title: 'Coffee with the girls',
    date: '2026-11-13',
    mood: 'happy',
    category: 'Friends & family',
    tags: ['coffee', 'friends'],
    content: 'We talked for three hours and nobody checked the time.',
    isDraft: false,
    ...overrides,
  }
}

async function run() {
  const health = await call('/api/health')
  check('Le serveur répond', health.status === 200)

  const A = await registerUser(nameA, password)
  const B = await registerUser(nameB, password)
  check('Deux utilisatrices créées et connectées', Boolean(A.cookie && B.cookie))

  const post = (body, cookie = A.cookie) =>
    call('/api/entries', { method: 'POST', body, cookie })

  // ----- Sans connexion -----
  const anonList = await call('/api/entries')
  const anonCreate = await call('/api/entries', { method: 'POST', body: entryBody() })
  check(
    'Sans connexion : lister et créer → 401',
    anonList.status === 401 && anonCreate.status === 401
  )

  // ----- Données invalides : toutes doivent être refusées -----
  const invalidCases = [
    ['Titre vide', { title: '   ' }],
    ["Titre qui n'est pas du texte", { title: 123 }],
    ['Date impossible (31 février)', { date: '2026-02-31' }],
    ['Date au mauvais format', { date: '13/11/2026' }],
    ['Humeur inconnue', { mood: 'furious' }],
    ['Catégorie inconnue', { category: 'Hackers' }],
    ['Entrée publiée sans texte', { content: '   ' }],
    ['Tags qui ne sont pas une liste', { tags: 'coffee' }],
    ['Plus de 8 tags', { tags: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'] }],
    ["isDraft qui n'est pas un booléen", { isDraft: 'yes' }],
  ]

  for (const [name, overrides] of invalidCases) {
    const res = await post(entryBody(overrides))
    check(`Refusé → 400 : ${name}`, res.status === 400 && Boolean(res.data?.fields))
  }

  const broken = await call('/api/entries', {
    method: 'POST',
    cookie: A.cookie,
    rawBody: '{"title": ',
  })
  check('JSON cassé → 400 (pas de plantage)', broken.status === 400)

  // ----- Création -----
  const created = await post(entryBody({ tags: ['#Coffee', ' friends ', 'coffee'] }))
  const entryId = created.data?.entry?.id
  check('Création valide → 201', created.status === 201 && Boolean(entryId))
  check(
    'Tags nettoyés : minuscules, sans #, sans doublon',
    JSON.stringify(created.data?.entry?.tags) === JSON.stringify(['coffee', 'friends'])
  )

  const draft = await post(
    entryBody({ title: 'Brouillon', date: '2026-11-15', mood: null, content: '', isDraft: true, tags: [] })
  )
  check(
    'Brouillon sans texte accepté → 201',
    draft.status === 201 && draft.data?.entry?.isDraft === true
  )

  // Une entrée avec un "%" dans le texte, pour tester la recherche plus bas
  await post(
    entryBody({
      title: 'Walk by the sea',
      date: '2026-11-05',
      mood: 'calm',
      category: 'Daily life',
      tags: ['sea'],
      content: 'The sea was so peaceful today. 100% worth it.',
    })
  )

  // ----- Liste, tri, recherche, filtres -----
  const list = await call('/api/entries', { cookie: A.cookie })
  const entries = list.data?.entries ?? []
  check('Liste : 3 entrées', list.status === 200 && entries.length === 3)
  check(
    'Liste triée de la plus récente à la plus ancienne',
    JSON.stringify(entries.map((e) => e.date)) ===
      JSON.stringify(['2026-11-15', '2026-11-13', '2026-11-05'])
  )
  check(
    'La liste contient un extrait mais pas le texte complet',
    entries[1]?.excerpt?.startsWith('We talked') && entries[1]?.content === undefined
  )

  const asc = await call('/api/entries?order=asc', { cookie: A.cookie })
  check('Tri croissant (?order=asc)', asc.data?.entries?.[0]?.date === '2026-11-05')

  const bySearch = await call('/api/entries?search=SEA', { cookie: A.cookie })
  check('Recherche dans le texte (majuscules ignorées)', bySearch.data?.entries?.length === 1)

  const byTag = await call('/api/entries?search=friends', { cookie: A.cookie })
  check('Recherche par tag', byTag.data?.entries?.length === 1)

  const byMood = await call('/api/entries?mood=calm', { cookie: A.cookie })
  check('Filtre par humeur', byMood.data?.entries?.length === 1)

  const byCategory = await call(`/api/entries?category=${encodeURIComponent('Daily life')}`, {
    cookie: A.cookie,
  })
  check('Filtre par catégorie', byCategory.data?.entries?.length === 1)

  const badFilter = await call('/api/entries?mood=furious', { cookie: A.cookie })
  check('Filtre avec une humeur inconnue → 400', badFilter.status === 400)

  const percent = await call(`/api/entries?search=${encodeURIComponent('%')}`, { cookie: A.cookie })
  check(
    'Chercher "%" trouve seulement le vrai "%" (pas toutes les entrées)',
    percent.data?.entries?.length === 1
  )

  const attack = await call(`/api/entries?search=${encodeURIComponent("'; DROP TABLE users; --")}`, {
    cookie: A.cookie,
  })
  const stillThere = await call('/api/auth/me', { cookie: A.cookie })
  check(
    'Recherche piégée (injection SQL) : traitée comme du simple texte',
    attack.status === 200 && attack.data?.entries?.length === 0 && stillThere.status === 200
  )

  // ----- Lecture d'une entrée -----
  const one = await call(`/api/entries/${entryId}`, { cookie: A.cookie })
  check(
    "Lecture d'une entrée → 200 avec le texte complet",
    one.status === 200 && one.data?.entry?.content?.startsWith('We talked')
  )

  // ----- Modification -----
  const updated = await call(`/api/entries/${entryId}`, {
    method: 'PUT',
    cookie: A.cookie,
    body: entryBody({ title: 'Coffee & cake', tags: ['cake'], mood: 'loved' }),
  })
  check(
    'Modification → 200 et champs changés',
    updated.status === 200 &&
      updated.data?.entry?.title === 'Coffee & cake' &&
      updated.data?.entry?.mood === 'loved'
  )
  check(
    'Les tags sont remplacés',
    JSON.stringify(updated.data?.entry?.tags) === JSON.stringify(['cake'])
  )

  const tagCount = db.prepare('SELECT COUNT(*) AS n FROM tags WHERE user_id = ?').get(A.id).n
  check('Les tags devenus inutiles sont supprimés (il en reste 2)', tagCount === 2)

  const badUpdate = await call(`/api/entries/${entryId}`, {
    method: 'PUT',
    cookie: A.cookie,
    body: entryBody({ title: '' }),
  })
  check('Modification invalide → 400', badUpdate.status === 400)

  // ----- Isolation : B face aux données de A -----
  const bList = await call('/api/entries', { cookie: B.cookie })
  check('B ne voit aucune entrée de A', bList.status === 200 && bList.data?.entries?.length === 0)

  const bGet = await call(`/api/entries/${entryId}`, { cookie: B.cookie })
  check("B ne peut pas lire l'entrée de A → 404", bGet.status === 404)

  const bPut = await call(`/api/entries/${entryId}`, {
    method: 'PUT',
    cookie: B.cookie,
    body: entryBody({ title: 'Hacked' }),
  })
  check("B ne peut pas modifier l'entrée de A → 404", bPut.status === 404)

  const bDelete = await call(`/api/entries/${entryId}`, { method: 'DELETE', cookie: B.cookie })
  check("B ne peut pas supprimer l'entrée de A → 404", bDelete.status === 404)

  const intact = await call(`/api/entries/${entryId}`, { cookie: A.cookie })
  check("L'entrée de A est intacte", intact.status === 200 && intact.data?.entry?.title === 'Coffee & cake')

  const spoof = await post(entryBody({ user_id: A.id, userId: A.id, tags: ['sea'] }), B.cookie)
  const bAfter = await call('/api/entries', { cookie: B.cookie })
  check(
    "B envoie l'id de A dans sa requête → l'entrée appartient quand même à B",
    spoof.status === 201 && bAfter.data?.entries?.length === 1
  )

  const aAfter = await call('/api/entries', { cookie: A.cookie })
  check("A ne voit pas l'entrée de B (elle en a toujours 3)", aAfter.data?.entries?.length === 3)

  const seaRows = db
    .prepare('SELECT COUNT(*) AS n FROM tags WHERE name = ? AND user_id IN (?, ?)')
    .get('sea', A.id, B.id).n
  check('Le même tag chez A et chez B ne pose pas de conflit (2 lignes)', seaRows === 2)

  // ----- Suppression -----
  const del = await call(`/api/entries/${entryId}`, { method: 'DELETE', cookie: A.cookie })
  check('Suppression → 204', del.status === 204)

  const gone = await call(`/api/entries/${entryId}`, { cookie: A.cookie })
  check('Entrée supprimée → 404 ensuite', gone.status === 404)

  const links = db.prepare('SELECT COUNT(*) AS n FROM entry_tags WHERE entry_id = ?').get(entryId).n
  check('Ses liens avec les tags sont supprimés', links === 0)

  const delAgain = await call(`/api/entries/${entryId}`, { method: 'DELETE', cookie: A.cookie })
  check('Supprimer deux fois → 404', delAgain.status === 404)

  // ----- Identifiants bizarres -----
  const weirdId = await call('/api/entries/abc', { cookie: A.cookie })
  const unknownId = await call('/api/entries/99999999', { cookie: A.cookie })
  check('Identifiant invalide ou inconnu → 404', weirdId.status === 404 && unknownId.status === 404)

  // ----- Cascade : supprimer les utilisatrices supprime tout ce qui leur appartient -----
  if (!KEEP) {
    db.prepare('DELETE FROM users WHERE id IN (?, ?)').run(A.id, B.id)
    const left = db
      .prepare(
        `SELECT
           (SELECT COUNT(*) FROM diary_entries WHERE user_id IN (?, ?)) +
           (SELECT COUNT(*) FROM tags WHERE user_id IN (?, ?)) AS n`
      )
      .get(A.id, B.id, A.id, B.id).n
    check('Supprimer les utilisatrices supprime aussi leurs entrées et leurs tags', left === 0)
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
    console.log("Supprime-les ensuite avec : DELETE FROM users WHERE username LIKE 'ta\\_%' ESCAPE '\\' OR username LIKE 'tb\\_%' ESCAPE '\\';")
  } else {
    db.prepare('DELETE FROM users WHERE username IN (?, ?)').run(nameA, nameB)
  }
  db.close()
}

process.exit(summary() ? 0 : 1)
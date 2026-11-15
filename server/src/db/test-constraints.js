import db from '../config/database.js'
import { initDatabase } from './init.js'

initDatabase()

// ----- Départ propre -----
db.prepare('DELETE FROM users WHERE username = ?').run('test_user')

// ----- Données valides : doivent réussir -----
db.prepare(
  'INSERT INTO users (username, email, password_hash, display_name) VALUES (?, ?, ?, ?)'
).run('test_user', 'test@example.com', 'not-a-real-hash', 'Test')

const userId = db.prepare('SELECT id FROM users WHERE username = ?').get('test_user').id

db.prepare(
  'INSERT INTO diary_entries (user_id, title, content, entry_date, mood, category) VALUES (?, ?, ?, ?, ?, ?)'
).run(userId, 'My first row', 'Hello from Node', '2026-11-15', 'happy', 'Daily life')

console.log('✅ Utilisateur et entrée créés\n')

const joined = db
  .prepare(
    `SELECT users.username, diary_entries.title, diary_entries.entry_date
     FROM diary_entries
     JOIN users ON users.id = diary_entries.user_id`
  )
  .all()
console.log('Jointure :', joined, '\n')

// ----- Tests qui doivent être REFUSÉS -----
function mustFail(name, expectedCode, action) {
  try {
    action()
    console.log(`❌ ${name} : la base l'a ACCEPTÉ (anormal)`)
  } catch (error) {
    const ok = error.code === expectedCode
    console.log(`${ok ? '✅' : '⚠️'} ${name} : refusé (${error.code})`)
  }
}

mustFail('Nom déjà pris (TEST_USER)', 'SQLITE_CONSTRAINT_UNIQUE', () =>
  db
    .prepare(
      'INSERT INTO users (username, email, password_hash, display_name) VALUES (?, ?, ?, ?)'
    )
    .run('TEST_USER', 'autre@example.com', 'x', 'Autre')
)

mustFail('Thème inexistant (blue)', 'SQLITE_CONSTRAINT_CHECK', () =>
  db.prepare('UPDATE users SET theme = ? WHERE username = ?').run('blue', 'test_user')
)

mustFail('Mauvais format de date', 'SQLITE_CONSTRAINT_CHECK', () =>
  db
    .prepare(
      'INSERT INTO diary_entries (user_id, title, entry_date, category) VALUES (?, ?, ?, ?)'
    )
    .run(userId, 'Test', '15/11/2026', 'Daily life')
)

mustFail('Entrée sans utilisateur (id 9999)', 'SQLITE_CONSTRAINT_FOREIGNKEY', () =>
  db
    .prepare(
      'INSERT INTO diary_entries (user_id, title, entry_date, category) VALUES (?, ?, ?, ?)'
    )
    .run(9999, 'Orpheline', '2026-11-15', 'Daily life')
)

// ----- Suppression en cascade -----
db.prepare('DELETE FROM users WHERE username = ?').run('test_user')
const left = db.prepare('SELECT COUNT(*) AS n FROM diary_entries').get().n
console.log(`\n${left === 0 ? '✅' : '❌'} Entrées restantes après suppression de l'utilisateur : ${left}`)

db.close()
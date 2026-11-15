import db from '../config/database.js'
import { initDatabase } from './init.js'

initDatabase()

console.log('SQLite version :', db.prepare('SELECT sqlite_version() AS v').get().v)
console.log('Clés étrangères :', db.pragma('foreign_keys', { simple: true }) === 1 ? 'ACTIVÉES ✅' : 'DÉSACTIVÉES ❌')

const tables = db
  .prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
  )
  .all()
console.log(`\nTables (${tables.length}) :`)
tables.forEach((table) => console.log('  -', table.name))

const indexes = db
  .prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND name LIKE 'idx_%' ORDER BY name")
  .all()
console.log(`\nIndex (${indexes.length}) :`)
indexes.forEach((index) => console.log('  -', index.name))

// Test : une entrée liée à un utilisateur qui n'existe pas doit être REFUSÉE
console.log('\nTest des clés étrangères...')
try {
  db.prepare(
    'INSERT INTO diary_entries (user_id, title, entry_date, category) VALUES (?, ?, ?, ?)'
  ).run(9999, 'Test', '2026-11-15', 'Daily life')
  console.log('❌ La base a accepté une entrée sans utilisateur : les clés étrangères ne marchent pas.')
} catch (error) {
  console.log('✅ Refusé comme prévu :', error.code)
}

db.close()
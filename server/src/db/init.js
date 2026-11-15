import fs from 'node:fs'
import path from 'node:path'
import db from '../config/database.js'

export function initDatabase() {
  const schema = fs.readFileSync(path.join(import.meta.dirname, 'schema.sql'), 'utf8')
  db.exec(schema)
}
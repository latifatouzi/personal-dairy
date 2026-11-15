import Database from 'better-sqlite3'
import path from 'node:path'

// Le fichier de la base vit dans le dossier server/, à côté de package.json
const DB_PATH = path.join(import.meta.dirname, '..', '..', 'life_archive.db')

const db = new Database(DB_PATH)

// Les clés étrangères sont DÉSACTIVÉES par défaut dans SQLite.
// Ce réglage est propre à chaque connexion : il faut donc l'activer ici.
db.pragma('foreign_keys = ON')

// Mode WAL : lectures et écritures plus fluides
db.pragma('journal_mode = WAL')

export default db
import db from '../../config/database.js'

// Ce qu'on a le droit d'envoyer au navigateur. Jamais password_hash.
function toPublicUser(row) {
  if (!row) return null

  return {
    id: row.id,
    username: row.username,
    email: row.email,
    displayName: row.display_name,
    bio: row.bio,
    avatarPath: row.avatar_path,
    theme: row.theme,
    createdAt: row.created_at,
  }
}

export function findUserById(id) {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id)
  return toPublicUser(row)
}

// Pour la connexion : retourne la ligne COMPLÈTE (avec le hachage). À ne jamais renvoyer au client.
export function findLoginRecord(identifier) {
  return db
    .prepare('SELECT id, password_hash FROM users WHERE username = ? OR email = ?')
    .get(identifier, identifier)
}

export function createUser({ username, email, passwordHash, displayName }) {
  const result = db
    .prepare(
      'INSERT INTO users (username, email, password_hash, display_name) VALUES (?, ?, ?, ?)'
    )
    .run(username, email, passwordHash, displayName)

  return findUserById(Number(result.lastInsertRowid))
}
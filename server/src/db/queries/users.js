import db from '../../config/database.js'

// Ce qu'on a le droit d'envoyer au navigateur. Jamais password_hash, jamais le nom du fichier de l'avatar.
function toPublicUser(row) {
  if (!row) return null

  return {
    id: row.id,
    username: row.username,
    email: row.email,
    displayName: row.display_name,
    bio: row.bio,
    // Le ?v= change quand le compte est modifié : le navigateur recharge la nouvelle photo
    avatarUrl: row.avatar_path
      ? `/api/account/avatar?v=${encodeURIComponent(row.updated_at)}`
      : null,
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

export function findPasswordHash(id) {
  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(id)
  return row ? row.password_hash : null
}

export function updateProfile(id, { displayName, username, email, bio }) {
  db.prepare(
    `UPDATE users
     SET display_name = ?, username = ?, email = ?, bio = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(displayName, username, email, bio, id)

  return findUserById(id)
}

export function updateTheme(id, theme) {
  db.prepare("UPDATE users SET theme = ?, updated_at = datetime('now') WHERE id = ?").run(theme, id)
  return findUserById(id)
}

export function updatePasswordHash(id, passwordHash) {
  db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(
    passwordHash,
    id
  )
}

export function getAvatarFilename(id) {
  const row = db.prepare('SELECT avatar_path FROM users WHERE id = ?').get(id)
  return row ? row.avatar_path : null
}

// Enregistre le nouvel avatar et retourne l'ancien nom de fichier (pour le supprimer du disque)
export function setAvatar(id, filename) {
  const run = db.transaction(() => {
    const previous = getAvatarFilename(id)

    db.prepare("UPDATE users SET avatar_path = ?, updated_at = datetime('now') WHERE id = ?").run(
      filename,
      id
    )
    return previous
  })

  return run()
}

export function clearAvatar(id) {
  return setAvatar(id, null)
}

// Supprime le compte (la base supprime en cascade tout ce qui lui appartient)
// et retourne les noms des fichiers à supprimer du disque. null = le compte n'existait pas.
export function deleteUserAndCollectFiles(id) {
  const run = db.transaction(() => {
    const photos = db
      .prepare('SELECT image_path FROM memories WHERE user_id = ?')
      .all(id)
      .map((row) => row.image_path)

    const avatar = getAvatarFilename(id)

    const result = db.prepare('DELETE FROM users WHERE id = ?').run(id)
    if (result.changes === 0) return null

    return avatar ? [...photos, avatar] : photos
  })

  return run()
}
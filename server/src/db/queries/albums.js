import db from '../../config/database.js'

// Même suite d'emojis que dans React : le serveur choisit, pas le navigateur
const EMOJIS = ['🌷', '🎀', '⭐', '🍓', '🌙', '💌']

function toAlbum(row) {
  return {
    id: row.id,
    name: row.name,
    emoji: row.emoji,
    memoryCount: row.memory_count,
    createdAt: row.created_at,
  }
}

const SELECT_ALBUM = `
  SELECT a.id, a.name, a.emoji, a.created_at,
         (SELECT COUNT(*) FROM memories m WHERE m.album_id = a.id) AS memory_count
  FROM memory_albums a`

export function listAlbums(userId) {
  const rows = db
    .prepare(`${SELECT_ALBUM} WHERE a.user_id = ? ORDER BY a.created_at, a.id`)
    .all(userId)

  return rows.map(toAlbum)
}

export function getAlbum(userId, id) {
  const row = db.prepare(`${SELECT_ALBUM} WHERE a.id = ? AND a.user_id = ?`).get(id, userId)
  return row ? toAlbum(row) : null
}

export function createAlbum(userId, name) {
  const existing = db
    .prepare('SELECT COUNT(*) AS n FROM memory_albums WHERE user_id = ?')
    .get(userId).n

  const result = db
    .prepare('INSERT INTO memory_albums (user_id, name, emoji) VALUES (?, ?, ?)')
    .run(userId, name, EMOJIS[existing % EMOJIS.length])

  return getAlbum(userId, Number(result.lastInsertRowid))
}

export function renameAlbum(userId, id, name) {
  const result = db
    .prepare('UPDATE memory_albums SET name = ? WHERE id = ? AND user_id = ?')
    .run(name, id, userId)

  return result.changes > 0 ? getAlbum(userId, id) : null
}

// Les souvenirs de l'album ne sont PAS supprimés : ON DELETE SET NULL les laisse "sans album"
export function deleteAlbum(userId, id) {
  const result = db
    .prepare('DELETE FROM memory_albums WHERE id = ? AND user_id = ?')
    .run(id, userId)

  return result.changes > 0
}
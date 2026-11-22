import db from '../../config/database.js'

function toMemory(row) {
  return {
    id: row.id,
    caption: row.caption,
    date: row.memory_date,
    tags: JSON.parse(row.tags),
    albumId: row.album_id,
    // L'adresse de la photo passe par l'API : on ne révèle jamais le nom du fichier sur le disque
    imageUrl: `/api/memories/${row.id}/image`,
    createdAt: row.created_at,
  }
}

// Un album appartient-il bien à cette utilisatrice ? (la base seule ne peut pas le vérifier)
export function albumBelongsTo(userId, albumId) {
  return Boolean(
    db.prepare('SELECT 1 FROM memory_albums WHERE id = ? AND user_id = ?').get(albumId, userId)
  )
}

export function listMemories(userId, { album }) {
  const where = ['user_id = ?']
  const params = [userId]

  if (album === 'none') {
    where.push('album_id IS NULL')
  } else if (album) {
    where.push('album_id = ?')
    params.push(Number(album))
  }

  const rows = db
    .prepare(
      `SELECT * FROM memories
       WHERE ${where.join(' AND ')}
       ORDER BY memory_date DESC, id DESC`
    )
    .all(...params)

  return rows.map(toMemory)
}

export function getMemory(userId, id) {
  const row = db.prepare('SELECT * FROM memories WHERE id = ? AND user_id = ?').get(id, userId)
  return row ? toMemory(row) : null
}

// Le nom du fichier sur le disque : jamais renvoyé au navigateur
export function getMemoryImage(userId, id) {
  const row = db
    .prepare('SELECT image_path FROM memories WHERE id = ? AND user_id = ?')
    .get(id, userId)

  return row ? row.image_path : null
}

export function createMemory(userId, { albumId, caption, date, tags, imagePath }) {
  const result = db
    .prepare(
      `INSERT INTO memories (user_id, album_id, caption, memory_date, image_path, tags)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(userId, albumId, caption, date, imagePath, JSON.stringify(tags))

  return getMemory(userId, Number(result.lastInsertRowid))
}

export function updateMemory(userId, id, { albumId, caption, date, tags }) {
  const result = db
    .prepare(
      `UPDATE memories
       SET album_id = ?, caption = ?, memory_date = ?, tags = ?
       WHERE id = ? AND user_id = ?`
    )
    .run(albumId, caption, date, JSON.stringify(tags), id, userId)

  return result.changes > 0 ? getMemory(userId, id) : null
}

// Supprime la ligne et retourne le nom du fichier, pour que la route supprime aussi le fichier
export function deleteMemory(userId, id) {
  const row = db
    .prepare('DELETE FROM memories WHERE id = ? AND user_id = ? RETURNING image_path')
    .get(id, userId)

  return row ? row.image_path : null
}
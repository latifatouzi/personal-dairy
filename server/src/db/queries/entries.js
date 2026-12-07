import db from '../../config/database.js'

const EXCERPT_LENGTH = 160

function makeExcerpt(content) {
  const flat = content.replace(/\s+/g, ' ').trim()
  return flat.length > EXCERPT_LENGTH ? `${flat.slice(0, EXCERPT_LENGTH).trimEnd()}…` : flat
}

// Dans LIKE, % et _ sont des jokers : on les neutralise pour chercher le texte tel quel
function escapeLike(text) {
  return text.replace(/[\\%_]/g, '\\$&')
}

// Ligne SQL → objet pour React (mêmes noms de champs que dans ton interface)
function toEntry(row, tags, { withContent }) {
  const entry = {
    id: row.id,
    title: row.title,
    date: row.entry_date,
    mood: row.mood,
    category: row.category,
    tags,
    excerpt: makeExcerpt(row.content),
    isDraft: row.is_draft === 1,
    hasPhoto: false, // il n'y a pas encore de table de photos pour les entrées
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }

  if (withContent) entry.content = row.content
  return entry
}

function getTagsForEntry(entryId) {
  return db
    .prepare(
      `SELECT t.name
       FROM entry_tags et
       JOIN tags t ON t.id = et.tag_id
       WHERE et.entry_id = ?
       ORDER BY t.name`
    )
    .all(entryId)
    .map((row) => row.name)
}

// Supprime les tags que plus aucune entrée n'utilise
function removeUnusedTags(userId) {
  db.prepare(
    'DELETE FROM tags WHERE user_id = ? AND id NOT IN (SELECT tag_id FROM entry_tags)'
  ).run(userId)
}

// Remplace tous les tags d'une entrée par la nouvelle liste
function saveTags(entryId, userId, tags) {
  db.prepare('DELETE FROM entry_tags WHERE entry_id = ?').run(entryId)

  const addTag = db.prepare('INSERT OR IGNORE INTO tags (user_id, name) VALUES (?, ?)')
  const findTag = db.prepare('SELECT id FROM tags WHERE user_id = ? AND name = ?')
  const link = db.prepare('INSERT OR IGNORE INTO entry_tags (entry_id, tag_id) VALUES (?, ?)')

  for (const name of tags) {
    addTag.run(userId, name)
    link.run(entryId, findTag.get(userId, name).id)
  }

  removeUnusedTags(userId)
}

// ----- Lire -----
export function getEntry(userId, id) {
  const row = db
    .prepare('SELECT * FROM diary_entries WHERE id = ? AND user_id = ?')
    .get(id, userId)

  if (!row) return null
  return toEntry(row, getTagsForEntry(row.id), { withContent: true })
}

export function listEntries(userId, { search, mood, category, order }) {
  const where = ['e.user_id = ?']
  const params = [userId]

  if (mood) {
    where.push('e.mood = ?')
    params.push(mood)
  }

  if (category) {
    where.push('e.category = ?')
    params.push(category)
  }

  if (search) {
    const like = `%${escapeLike(search)}%`
    where.push(
      `(e.title LIKE ? ESCAPE '\\'
        OR e.content LIKE ? ESCAPE '\\'
        OR EXISTS (
          SELECT 1 FROM entry_tags et
          JOIN tags t ON t.id = et.tag_id
          WHERE et.entry_id = e.id AND t.name LIKE ? ESCAPE '\\'
        ))`
    )
    params.push(like, like, like)
  }

  // Le sens du tri ne vient jamais directement de l'utilisateur : on choisit entre deux mots fixes
  const direction = order === 'asc' ? 'ASC' : 'DESC'

  const rows = db
    .prepare(
      `SELECT e.* FROM diary_entries e
       WHERE ${where.join(' AND ')}
       ORDER BY e.entry_date ${direction}, e.id ${direction}`
    )
    .all(...params)

  // Tous les tags de l'utilisatrice en UNE requête, rangés par entrée
  const tagRows = db
    .prepare(
      `SELECT et.entry_id, t.name
       FROM entry_tags et
       JOIN tags t ON t.id = et.tag_id
       WHERE t.user_id = ?
       ORDER BY t.name`
    )
    .all(userId)

  const tagsByEntry = new Map()
  for (const row of tagRows) {
    if (!tagsByEntry.has(row.entry_id)) tagsByEntry.set(row.entry_id, [])
    tagsByEntry.get(row.entry_id).push(row.name)
  }

  return rows.map((row) => toEntry(row, tagsByEntry.get(row.id) ?? [], { withContent: false }))
}

// ----- Créer -----
export function createEntry(userId, data) {
  const run = db.transaction(() => {
    const result = db
      .prepare(
        `INSERT INTO diary_entries (user_id, title, content, entry_date, mood, category, is_draft)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(userId, data.title, data.content, data.date, data.mood, data.category, data.isDraft ? 1 : 0)

    const id = Number(result.lastInsertRowid)
    saveTags(id, userId, data.tags)
    return id
  })

  return getEntry(userId, run())
}

// ----- Modifier -----
export function updateEntry(userId, id, data) {
  const run = db.transaction(() => {
    const result = db
      .prepare(
        `UPDATE diary_entries
         SET title = ?, content = ?, entry_date = ?, mood = ?, category = ?, is_draft = ?,
             updated_at = datetime('now')
         WHERE id = ? AND user_id = ?`
      )
      .run(data.title, data.content, data.date, data.mood, data.category, data.isDraft ? 1 : 0, id, userId)

    if (result.changes === 0) return false // introuvable, ou pas à elle

    saveTags(id, userId, data.tags)
    return true
  })

  return run() ? getEntry(userId, id) : null
}

// ----- Supprimer -----
export function deleteEntry(userId, id) {
  const run = db.transaction(() => {
    const result = db
      .prepare('DELETE FROM diary_entries WHERE id = ? AND user_id = ?')
      .run(id, userId)

    if (result.changes === 0) return false

    removeUnusedTags(userId)
    return true
  })

  return run()
}

// ----- Export : toutes les entrées avec leur texte complet -----
export function exportEntries(userId) {
  const rows = db
    .prepare('SELECT * FROM diary_entries WHERE user_id = ? ORDER BY entry_date, id')
    .all(userId)

  const tagRows = db
    .prepare(
      `SELECT et.entry_id, t.name
       FROM entry_tags et
       JOIN tags t ON t.id = et.tag_id
       WHERE t.user_id = ?
       ORDER BY t.name`
    )
    .all(userId)

  const tagsByEntry = new Map()
  for (const row of tagRows) {
    if (!tagsByEntry.has(row.entry_id)) tagsByEntry.set(row.entry_id, [])
    tagsByEntry.get(row.entry_id).push(row.name)
  }

  return rows.map((row) => {
    const entry = toEntry(row, tagsByEntry.get(row.id) ?? [], { withContent: true })
    delete entry.excerpt // doublon du texte complet
    delete entry.hasPhoto // pas encore de photos d'entrées
    return entry
  })
}
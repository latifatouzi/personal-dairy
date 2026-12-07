import db from '../../config/database.js'
import { todayISO } from '../../utils/dates.js'

// Le statut est CALCULÉ à chaque fois, jamais stocké : une lettre se déverrouille toute seule le jour J
function getStatus(row, today) {
  if (row.open_on > today) return 'locked'
  return row.opened_at ? 'opened' : 'ready'
}

function toLetter(row, today) {
  const letter = {
    id: row.id,
    title: row.title,
    writtenOn: row.written_on,
    openOn: row.open_on,
    openedAt: row.opened_at,
    status: getStatus(row, today),
  }

  // Deuxième verrou : même si le SQL avait fourni un texte, il ne part que si le sceau est brisé
  if (row.body !== undefined && row.body !== null && letter.status === 'opened') {
    letter.body = row.body
  }

  return letter
}

export function listLetters(userId) {
  const today = todayISO()

  // Aucune colonne "body" ici : la liste ne PEUT pas contenir de texte
  const rows = db
    .prepare(
      `SELECT id, title, written_on, open_on, opened_at
       FROM future_letters
       WHERE user_id = ?
       ORDER BY open_on, id`
    )
    .all(userId)

  return rows.map((row) => toLetter(row, today))
}

export function getLetter(userId, id) {
  const today = todayISO()

  // Premier verrou : la base elle-même ne rend le texte que si la lettre est ouverte
  const row = db
    .prepare(
      `SELECT id, title, written_on, open_on, opened_at,
              CASE WHEN open_on <= ? AND opened_at IS NOT NULL THEN body END AS body
       FROM future_letters
       WHERE id = ? AND user_id = ?`
    )
    .get(today, id, userId)

  return row ? toLetter(row, today) : null
}

export function createLetter(userId, { title, body, openOn }) {
  const result = db
    .prepare(
      `INSERT INTO future_letters (user_id, title, body, written_on, open_on)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(userId, title, body, todayISO(), openOn)

  // Une lettre qu'on vient d'écrire est verrouillée : la réponse ne contient donc pas son texte
  return getLetter(userId, Number(result.lastInsertRowid))
}

export function openLetter(userId, id) {
  const today = todayISO()

  const row = db
    .prepare('SELECT open_on FROM future_letters WHERE id = ? AND user_id = ?')
    .get(id, userId)

  if (!row) return { result: 'not_found' }
  if (row.open_on > today) return { result: 'locked', openOn: row.open_on }

  // "opened_at IS NULL" : une lettre déjà ouverte garde sa date d'ouverture d'origine
  db.prepare(
    `UPDATE future_letters
     SET opened_at = ?
     WHERE id = ? AND user_id = ? AND opened_at IS NULL AND open_on <= ?`
  ).run(today, id, userId, today)

  return { result: 'ok', letter: getLetter(userId, id) }
}

export function deleteLetter(userId, id) {
  const result = db
    .prepare('DELETE FROM future_letters WHERE id = ? AND user_id = ?')
    .run(id, userId)

  return result.changes > 0
}

// Pour l'export : le texte n'est inclus QUE pour les lettres dont le sceau est brisé
export function exportLetters(userId) {
  const today = todayISO()

  const rows = db
    .prepare(
      `SELECT id, title, written_on, open_on, opened_at,
              CASE WHEN open_on <= ? AND opened_at IS NOT NULL THEN body END AS body
       FROM future_letters
       WHERE user_id = ?
       ORDER BY open_on, id`
    )
    .all(today, userId)

  return rows.map((row) => {
    const letter = toLetter(row, today)
    return { ...letter, body: letter.body ?? null }
  })
}
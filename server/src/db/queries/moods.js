import db from '../../config/database.js'

function toMood(row) {
  return { date: row.mood_date, mood: row.mood, note: row.note }
}

export function listMoods(userId, { from, to }) {
  const where = ['user_id = ?']
  const params = [userId]

  if (from) {
    where.push('mood_date >= ?')
    params.push(from)
  }
  if (to) {
    where.push('mood_date <= ?')
    params.push(to)
  }

  const rows = db
    .prepare(
      `SELECT mood_date, mood, note FROM moods
       WHERE ${where.join(' AND ')}
       ORDER BY mood_date`
    )
    .all(...params)

  return rows.map(toMood)
}

// Crée l'humeur du jour, ou la remplace si elle existe déjà (grâce au UNIQUE du schéma)
export function saveMood(userId, date, { mood, note }) {
  db.prepare(
    `INSERT INTO moods (user_id, mood_date, mood, note)
     VALUES (?, ?, ?, ?)
     ON CONFLICT (user_id, mood_date)
     DO UPDATE SET mood = excluded.mood, note = excluded.note`
  ).run(userId, date, mood, note)

  const row = db
    .prepare('SELECT mood_date, mood, note FROM moods WHERE user_id = ? AND mood_date = ?')
    .get(userId, date)

  return toMood(row)
}

export function deleteMood(userId, date) {
  const result = db
    .prepare('DELETE FROM moods WHERE user_id = ? AND mood_date = ?')
    .run(userId, date)

  return result.changes > 0
}
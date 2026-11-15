import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { COOKIE_NAME } from '../utils/session.js'
import { findUserById } from '../db/queries/users.js'

export function requireAuth(req, res, next) {
  const token = req.cookies[COOKIE_NAME]

  if (!token) {
    return res.status(401).json({ error: 'Please log in first.' })
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] })

    // On relit l'utilisateur dans la base : si son compte a été supprimé, le jeton ne suffit plus
    const user = findUserById(Number(payload.sub))
    if (!user) {
      return res.status(401).json({ error: 'Please log in again.' })
    }

    req.user = user
    next()
  } catch {
    return res.status(401).json({ error: 'Your session has expired. Please log in again.' })
  }
}
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'

export const COOKIE_NAME = 'la_token'

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000

const cookieOptions = {
  httpOnly: true, // illisible par le JavaScript de la page
  sameSite: 'lax', // n'est pas envoyé depuis d'autres sites (protège contre le CSRF)
  secure: env.isProduction, // en production, uniquement via HTTPS
  path: '/',
}

// Fabrique le jeton signé et le dépose dans un cookie
export function issueSession(res, userId) {
  const token = jwt.sign({ sub: String(userId) }, env.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: '7d',
  })
  res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: SEVEN_DAYS_MS })
}

// Efface le cookie (déconnexion)
export function clearSession(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions)
}
import fs from 'node:fs'
import path from 'node:path'

// Dossier des photos : dans server/, jamais servi directement au public
export const UPLOAD_DIR = path.join(import.meta.dirname, '..', '..', 'uploads')

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024 // 5 Mo
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024 // 2 Mo

fs.mkdirSync(UPLOAD_DIR, { recursive: true })
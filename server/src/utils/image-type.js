const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

export const MIME_BY_EXT = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
}

// Lit les premiers octets du fichier pour deviner son VRAI type. Retourne null si ce n'est pas une image acceptée.
export function detectImageType(buffer) {
  if (buffer.length < 12) return null

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', mime: MIME_BY_EXT.jpg }
  }

  if (buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return { ext: 'png', mime: MIME_BY_EXT.png }
  }

  if (buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 12) === 'WEBP') {
    return { ext: 'webp', mime: MIME_BY_EXT.webp }
  }

  const gifHead = buffer.toString('latin1', 0, 6)
  if (gifHead === 'GIF87a' || gifHead === 'GIF89a') {
    return { ext: 'gif', mime: MIME_BY_EXT.gif }
  }

  return null
}
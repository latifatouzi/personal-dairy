const JWT_SECRET = process.env.JWT_SECRET

// Sans clé solide, le serveur refuse de démarrer plutôt que de tourner avec une sécurité cassée
if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error('❌ JWT_SECRET is missing or too short (32 characters minimum). Check server/.env')
  process.exit(1)
}

export const env = {
  port: process.env.PORT || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  jwtSecret: JWT_SECRET,
  isProduction: process.env.NODE_ENV === 'production',
}
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
   server: {
    port: 5173,
    strictPort: true, // si 5173 est occupé, Vite s'arrête au lieu de changer de port
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
})

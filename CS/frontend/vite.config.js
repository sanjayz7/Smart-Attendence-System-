import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Proxy ONLY Flask API endpoints and form-POST targets.
// All SPA page routes (/, /analytics, /admin, /qr-attendance …) are handled
// by React Router inside the browser — Vite should NOT forward them to Flask.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      // JSON API endpoints
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
      },
      // Flask form-POST endpoints (React pages POST to these)
      '/register': { target: 'http://localhost:5000', changeOrigin: true },
      '/train': { target: 'http://localhost:5000', changeOrigin: true },
      '/auto_attendance': { target: 'http://localhost:5000', changeOrigin: true },
      '/manual_attendance': { target: 'http://localhost:5000', changeOrigin: true },
      '/qr_attendance': { target: 'http://localhost:5000', changeOrigin: true },
      '/export_attendance': { target: 'http://localhost:5000', changeOrigin: true },
      '/remove_student': { target: 'http://localhost:5000', changeOrigin: true },
      '/status': { target: 'http://localhost:5000', changeOrigin: true },
      // NOTE: /admin is NOT proxied — React Router handles the /admin page,
      // and the React AdminPage component POST to /api/admin_data.
    }
  }
})

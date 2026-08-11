import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      // Only used if something calls a relative /api path instead of the
      // configured api.js instance (which already targets VITE_API_BASE_URL
      // directly, so this proxy currently sees no real traffic). Target
      // corrected to the actual Spring Boot backend port (was pointing at
      // 5287, a leftover from elsewhere). Vite's dev-server-only proxy - not
      // used by `vite build`, so this has no effect on the Vercel deployment.
      '/api': {
        target: 'http://localhost:9090',
        changeOrigin: true
      }
    }
  }
})


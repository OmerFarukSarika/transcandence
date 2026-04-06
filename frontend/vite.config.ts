import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    watch: {
      usePolling: true
    },
    host: true,
    port: 5173,
    allowedHosts: [
      '10.12.17.6.nip.io',
      'localhost'
    ]
  }
})
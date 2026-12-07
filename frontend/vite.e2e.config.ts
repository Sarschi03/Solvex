import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Dedicated test ports; never reuse the developer's running API or Vite server.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': { target: 'http://127.0.0.1:3180' } } },
})

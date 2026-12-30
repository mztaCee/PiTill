import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

/** Pi Sandbox embed policy. Do not add X-Frame-Options. */
const sandboxCsp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://sdk.minepi.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data:",
  "connect-src 'self' https://socialchain.app https://sdk.minepi.com ws://localhost:5173 http://localhost:5173",
  "frame-ancestors 'self' https://*.pinet.com https://*.minepi.com",
].join('; ')

export default defineConfig({
  // GitHub Pages serves the app under /<repo>/; set VITE_BASE=/Zitere/ for that build.
  base: process.env.VITE_BASE ?? '/',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
    headers: {
      'Content-Security-Policy': sandboxCsp,
    },
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
  preview: {
    port: 5173,
    strictPort: true,
    headers: {
      'Content-Security-Policy': sandboxCsp,
    },
  },
})

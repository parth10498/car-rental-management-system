import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const backendProxy = {
  '/api': {
    target: 'http://localhost:8000',
    changeOrigin: true,
    xfwd: true,
  },
  '/sanctum': {
    target: 'http://localhost:8000',
    changeOrigin: true,
    xfwd: true,
  },
  '/storage': {
    target: 'http://localhost:8000',
    changeOrigin: true,
    xfwd: true,
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: 'localhost',
    port: 5173,
    allowedHosts: true,
    proxy: backendProxy,
  },
  preview: {
    host: 'localhost',
    port: 5174,
    allowedHosts: true,
    proxy: backendProxy,
  },
})

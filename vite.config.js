import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/style.json': 'http://localhost:3000',
      '/tiles': 'http://localhost:3000',
      '/fonts': 'http://localhost:3000',
      '/sprites': 'http://localhost:3000',
      '/route': 'http://localhost:3000'
    }
  }
})

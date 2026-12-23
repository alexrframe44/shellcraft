import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Use relative asset paths so the built bundle works identically on
// Tauri desktop (tauri.localhost) and GitHub Pages (/shellcraft/).
export default defineConfig({
  base: './',
  plugins: [react()],
})

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'


export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  // GitHub Pages отдаёт проект из подпапки /LeyCore-react/,
  // в dev удобнее открывать http://localhost:5173/ без префикса.
  base: mode === 'production' ? '/LeyCore-react/' : '/',
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
}))
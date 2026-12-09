import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'
import path from 'node:path'


// GitHub Pages отдаёт 404.html на любой неизвестный путь.
// Копия собранного index.html позволяет React Router поднять SPA по прямому URL.
function copyIndexTo404() {
  let outDir
  return {
    name: 'copy-index-to-404',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const from = path.join(outDir, 'index.html')
      const to = path.join(outDir, '404.html')
      if (!fs.existsSync(from)) {
        console.warn('[copy-index-to-404] index.html не найден — пропуск')
        return
      }
      fs.copyFileSync(from, to)
      console.log('[copy-index-to-404] 404.html ← index.html')
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), copyIndexTo404()],
  // GitHub Pages отдаёт проект из подпапки /LeyCore-react/,
  // в dev удобнее открывать http://localhost:5173/ без префикса.
  base: mode === 'production' ? '/LeyCore-react/' : '/',
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
}))
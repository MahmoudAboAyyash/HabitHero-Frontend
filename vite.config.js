import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  test: {
    // Vitest führt die Logik- und Komponententests aus. Die Browsertests laufen separat mit Playwright.
    include: ['tests/**/*.test.js'],
    // Auch ungetestete Vue- und JavaScript-Dateien unter src zählen für die Abdeckung.
    coverage: { include: ['src/**/*.vue', 'src/**/*.js'], reporter: ['text', 'html', 'json-summary'] },
  },
  plugins: [
    vue(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})

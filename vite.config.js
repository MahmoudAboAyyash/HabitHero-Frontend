import { fileURLToPath, URL } from 'node:url'

import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderContact } from './legal-contact.js'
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
    {
      name: 'legal-contact',
      apply: 'build',
      writeBundle({ dir }) {
        for (const page of ['impressum.html', 'datenschutz.html']) {
          const file = join(dir, page)
          writeFileSync(file, renderContact(readFileSync(file, 'utf8'), process.env))
        }
      },
    },
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})

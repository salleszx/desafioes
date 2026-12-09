import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // No GitHub Pages o site fica em /desafioes/; no computador, na raiz.
  base: process.env.BASE_PATH ?? '/',
  plugins: [vue(), tailwindcss()],
  test: {
    include: ['src/**/*.test.ts'],
  },
})

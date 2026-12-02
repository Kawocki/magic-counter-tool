import { defineConfig } from 'vite';
// base: './' → relative Pfade, die Seite läuft in jedem Unterordner (z. B. /naehen/).
// Alternativ feste Basis: BASE_URL=/naehen/ npm run build
export default defineConfig({
  base: process.env.BASE_URL || './',
  build: { outDir: 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
  test: { include: ['tests/**/*.test.ts'] },
});

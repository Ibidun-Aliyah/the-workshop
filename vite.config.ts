/// <reference types="vitest/config" />
// Vite build configuration.
// - React plugin: compiles .tsx files.
// - PWA plugin: makes the app installable and work offline after the first visit.
// - `base`: GitHub Pages serves the site from /the-workshop/, so in production
//   every file path starts with that. Locally (npm run dev) it is just "/".
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? (process.env.BASE_PATH ?? '/the-workshop/') : '/',
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@content': fileURLToPath(new URL('./content', import.meta.url)),
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt', // ask before switching to a new version (work is autosaved anyway)
      includeAssets: ['favicon.svg', 'icons/*.png'],
      manifest: {
        name: 'The Workshop — Engineering Lab',
        short_name: 'Workshop',
        description: 'Hands-on virtual lab for robotics, mechatronics and power systems.',
        theme_color: '#1f6f78',
        background_color: '#f7f8fa',
        display: 'standalone',
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Precache every built file, so lazy-loaded stations also work offline.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json,wasm}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: 'index.html',
      },
    }),
  ],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1000, // the lazy 3D chunk is ~950 kB raw / ~250 kB gzipped
    // 3D libraries are split off automatically because the 3D page is lazy-loaded.
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'content/**/*.test.ts'],
  },
}));

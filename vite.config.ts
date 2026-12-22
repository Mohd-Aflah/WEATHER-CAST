import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2022',
    // three.js is inherently large; it's only loaded by the Home globe chunk.
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: {
        // Only split out the always-needed React core. Everything else is left to
        // Rollup so heavy libraries (recharts, leaflet, three) stay in the lazy
        // route chunks that actually use them instead of loading on first paint.
        manualChunks(id) {
          if (/[\/]node_modules[\/](react|react-dom|scheduler|wouter)[\/]/.test(id)) return 'react-vendor';
        },
      },
    },
  },
});

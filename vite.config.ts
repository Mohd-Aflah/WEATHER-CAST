import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'wouter'],
          'ui-vendor': ['framer-motion', 'lucide-react', '@radix-ui/react-toast', 'recharts'],
          'three-vendor': ['three', '@react-three/fiber', '@react-three/drei', 'react-globe.gl'],
          'map-vendor': ['leaflet', 'react-leaflet']
        }
      }
    }
  },
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './', // Para despliegues en subcarpetas /traductor/
  // Nominalia sirve .mjs como application/octet-stream. Mantén bytes del worker
  // original y genera una extensión JS compatible solo en ese despliegue.
  build: process.env.TRADUCTOR_NOMINALIA==='1' ? {
    rolldownOptions: { output: { assetFileNames: asset => asset.names.some(n=>n.endsWith('pdf.worker.min.mjs')) ? 'assets/[name]-[hash].module.js' : 'assets/[name]-[hash][extname]' } }
  } : undefined,
  server: {
    port: 5175,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  preview: { port: 5175 },
});

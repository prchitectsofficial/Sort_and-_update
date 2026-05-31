import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // All /api calls during dev are proxied to Express
      '/api': {
        target:      'http://localhost:5000',
        changeOrigin: true,
        credentials: true,
      },
    },
  },
});

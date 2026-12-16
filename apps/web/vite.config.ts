import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/health': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
      },
      '/meeting-types': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
      },
      '/bookings': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
      },
    },
  },
});

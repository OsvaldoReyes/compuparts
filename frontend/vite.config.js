import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Puerto 5173: el backend permite este origen en CORS_ORIGIN.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
  },
});

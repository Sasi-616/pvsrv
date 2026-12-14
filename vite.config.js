import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `npm run dev:app` serves the React app with hot reload and sends API calls
// to the local Cloudflare stand-in (`npm run dev:api`, port 8788).
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    assetsDir: 'static',
    emptyOutDir: true
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:8788',
      '/media': 'http://127.0.0.1:8788',
      '/sitemap.xml': 'http://127.0.0.1:8788'
    }
  }
});

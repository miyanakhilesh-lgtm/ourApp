import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Configure a development proxy so that API requests to `/api/*` are forwarded
// to the Express backend.  This eliminates CORS issues during development
// and allows the frontend to refer to the API with a relative path.
// The target URL is configurable via the `VITE_API_PROXY_TARGET` environment
// variable and defaults to `http://localhost:8080`.

const API_TARGET = process.env.VITE_API_PROXY_TARGET || 'http://localhost:8080'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: API_TARGET,
        changeOrigin: true,
      },
    },
  },
})

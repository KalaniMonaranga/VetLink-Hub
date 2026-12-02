import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// A hosted frontend (Vercel, Netlify, ...) has no API on its own origin, so a
// production build without VITE_API_BASE_URL sends login/register requests to
// a URL that returns 404 ("The requested resource could not be found").
const warnMissingApiUrl = (mode) => {
  const env = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env };
  if (!env.VITE_API_BASE_URL) {
    console.warn(
      '\n[VetLink-Hub] VITE_API_BASE_URL is not set. API calls will go to "/api/v1" on the\n' +
        'frontend host. On Vercel set VITE_API_BASE_URL=https://<backend>/api/v1 and\n' +
        'VITE_SOCKET_URL=https://<backend>, then redeploy.\n'
    )
  }
}

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  if (command === 'build') warnMissingApiUrl(mode)
  return {
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => proxyReq.removeHeader('origin'));
        },
      },
      '/socket.io': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        ws: true,
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => proxyReq.removeHeader('origin'));
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/tests/setup.js'],
  },
}
})

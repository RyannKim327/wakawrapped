import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  // Use the GitHub Pages base path only for production builds.
  base: command === 'build' ? '/wakawrapped/' : '/',
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  server: {
    proxy: {
      // Dev-only proxy to avoid browser CORS when calling the WakaTime API.
      // Requests to /api/wakatime/* are forwarded to https://wakatime.com/api/v1/*
      '/api/wakatime': {
        target: 'https://wakatime.com',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api\/wakatime/, '/api/v1'),
      },
    },
  },
}))

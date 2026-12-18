import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  // Use the GitHub Pages base path only for production builds.
  base: command === 'build' ? '/wakawrapped/' : '/',
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
}))

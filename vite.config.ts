import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

const offlineBuild: Plugin = {
  name: 'offline-static-build',
  apply: 'build',
  transformIndexHtml(html) {
    return html
      .replace("connect-src 'self' ws://127.0.0.1:*", "connect-src 'none'")
      .replace("script-src 'self' 'unsafe-inline'", "script-src 'self'");
  },
};

export default defineConfig({
  base: './',
  plugins: [react(), tailwind(), offlineBuild],
  build: { sourcemap: false, modulePreload: { polyfill: false } },
});

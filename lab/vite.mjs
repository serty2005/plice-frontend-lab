import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { join } from 'node:path';
import { config, host, getPort, projectRoot, root } from './config.mjs';
import { mockHttp, sessionControl } from './mock-http.mjs';

export const originsFor = (port = getPort()) => Object.fromEntries(
  Object.entries(config).map(([area, definition]) => [area, 'http://' + host + ':' + (port + definition.portOffset)]),
);

const guard = `(() => {
  const local = value => {
    try { return new URL(value, location.href).origin === location.origin; } catch { return false; }
  };
  document.addEventListener('click', event => {
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (link && !local(link.href)) event.preventDefault();
  }, true);
  const open = window.open.bind(window);
  window.open = (url, ...args) => !url || local(url) ? open(url, ...args) : null;
})();`;

function csp(area, port) {
  const selectors = area
    ? ["default-src 'self'", "connect-src 'self' ws://127.0.0.1:" + port + ' ws://*.localhost:' + port,
      "img-src 'self' data: blob:", "font-src 'self' data:", "style-src 'self' 'unsafe-inline'",
      "script-src 'self' 'unsafe-inline'", "worker-src 'self' blob:", "object-src 'none'", "form-action 'self'", "base-uri 'none'"]
    : ["default-src 'self'", "style-src 'self' 'unsafe-inline'", "script-src 'self' 'unsafe-inline'",
      "img-src 'self' data:", "font-src 'self' data:", "frame-src http://*.localhost:* http://127.0.0.1:*",
      "connect-src 'self'", "form-action 'self'", "object-src 'none'", "base-uri 'none'"];
  return selectors.join('; ');
}

function cloudFonts(area) {
  return {
    name: 'local-cloud-fonts',
    enforce: 'pre',
    transform(code, id) {
      if (area !== 'cloud' || !id.replaceAll('\\', '/').endsWith('/cloud-ui-g/src/index.css')) return;
      const remote = /^@import url\('https:\/\/fonts\.googleapis\.com\/css2[^']+'\);/m;
      if (!remote.test(code)) throw new Error('Review the upstream Cloud font boundary before building');
      const imports = [
        ...[400, 500, 600, 700].map(weight => '@import "@fontsource/inter/' + weight + '.css";'),
        ...[400, 500, 600].map(weight => '@import "@fontsource/jetbrains-mono/' + weight + '.css";'),
      ];
      return code.replace(remote, imports.join('\n'));
    },
  };
}

function originGuard(implementation, area, port) {
  return {
    name: 'local-compose-host-boundary',
    transformIndexHtml: {
      order: 'pre',
      handler() {
        const content = csp(area, port).replace(/ ws:\/\/127\.0\.0\.1:\d+ ws:\/\/\*\.localhost:\d+/, ' ws://127.0.0.1:* ws://*.localhost:*');
        const meta = { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content }, injectTo: 'head-prepend' };
        return area ? [
          meta,
          { tag: 'script', children: [guard, implementation?.hostScript ?? ''].join('\n'), injectTo: 'head-prepend' },
          { tag: 'script', attrs: { src: '/__lab/locale.js' }, injectTo: 'head-prepend' },
        ] : [meta];
      },
    },
  };
}

function controls(area, implementation, sessions, origins, port) {
  function configure(server) {
      server.middlewares.use((req, res, next) => {
        res.setHeader('content-security-policy', csp(area, port));
        res.setHeader('referrer-policy', 'no-referrer');
        res.setHeader('x-content-type-options', 'nosniff');
        next();
      });
      server.middlewares.use(area ? mockHttp(area, implementation, sessions) : sessionControl(sessions, origins));
      if (area) server.httpServer?.on('upgrade', (request, socket, head) => {
        if (implementation.upgrade?.({ request, socket, head, sessions })) return;
        socket.end('HTTP/1.1 501 Not Implemented\r\nConnection: close\r\n\r\n');
      });
  }
  return { name: 'local-mock-http', configureServer: configure, configurePreviewServer: configure };
}

export function viteConfig({ area, implementation, origins, sessions, port = getPort(), referenceRoot }) {
  const appRoot = area ? referenceRoot ?? projectRoot(area) : root;
  const serverPort = port + (area ? config[area].portOffset : 0);
  return {
    configFile: false,
    root: appRoot,
    base: '/',
    mode: 'lab-local',
    envFile: false,
    envPrefix: 'FRONTEND_LAB_LOCAL_ONLY_',
    plugins: [cloudFonts(area), react(), ...(area === 'platform' ? [] : [tailwind()]), originGuard(implementation, area, serverPort),
      ...(sessions ? [controls(area, implementation, sessions, origins, serverPort)] : [])],
    preview: { host, port: serverPort, strictPort: true, cors: false, allowedHosts: ['.localhost'] },
    resolve: area === 'edge' ? { alias: { '@': appRoot } } : {},
    define: {
      ...(area === 'cloud' ? { 'import.meta.env.VITE_CLOUD_API_BASE': '"/api/v1"' } : {}),
      ...(area === 'edge' ? { 'import.meta.env.VITE_POS_API_BASE': '"/api/v1"' } : {}),
    },
    build: { outDir: join(root, 'dist', area ?? 'launcher'), emptyOutDir: true, sourcemap: false },
  };
}

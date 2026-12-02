import { build, preview } from 'vite';
import { join } from 'node:path';
import { config, getPort, host, root } from './config.mjs';
import { createSessions } from './mock-http.mjs';
import { originsFor, viteConfig } from './vite.mjs';

const args = process.argv.slice(2);
const built = args.includes('--preview');
const area = args.find(arg => arg !== '--preview');
if (area && !Object.hasOwn(config, area)) throw new Error('Expected cloud, edge or platform');
const areas = area ? [area] : Object.keys(config);
const port = getPort();
const allOrigins = originsFor(port);
const origins = Object.fromEntries(areas.map(key => [key, allOrigins[key]]));
const implementations = Object.fromEntries(await Promise.all(
  areas.map(async key => [key, await import(new URL('../lab-v2/' + key + '/mock.mjs', import.meta.url))]),
));
const sessions = createSessions(implementations);
const servers = [];
const watchers = [];

async function watchBuild(options) {
  const watcher = await build({ ...options, build: { ...options.build, watch: {}, minify: false } });
  watchers.push(watcher);
  await new Promise((resolve, reject) => {
    const ready = event => {
      if (event.code === 'END' || event.code === 'ERROR') {
        watcher.off('event', ready);
        if (event.code === 'ERROR') reject(event.error);
        else resolve();
      }
    };
    watcher.on('event', ready);
  });
}

async function stop() {
  for (const server of servers) server.httpServer.closeAllConnections();
  await Promise.all([
    ...servers.map(server => new Promise(resolve => server.httpServer.close(resolve))),
    ...watchers.map(watcher => watcher.close()),
  ]);
}

try {
  for (const key of [undefined, ...areas]) {
    const options = viteConfig({ area: key, implementation: implementations[key], origins, sessions, port });
    if (!built) {
      options.build.outDir = join(root, 'dist-dev', key ?? 'launcher');
      await watchBuild(options);
    }
    servers.push(await preview(options));
  }
} catch (error) {
  await stop();
  throw error;
}

console.log('Plice Frontend Lab: http://' + host + ':' + port + '/');
for (const key of areas) console.log(config[key].name + ': ' + origins[key] + '/__lab/launch');
if (!built) console.log('Source files are watched. Reload the browser after the next build.');

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => { void stop().then(() => process.exit(0)); });
}

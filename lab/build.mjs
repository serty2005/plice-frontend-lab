import { build } from 'vite';
import { config } from './config.mjs';
import { viteConfig } from './vite.mjs';

for (const area of [undefined, ...Object.keys(config)]) {
  const implementation = area ? await import(new URL('../lab-v2/' + area + '/mock.mjs', import.meta.url)) : undefined;
  await build(viteConfig({ area, implementation }));
}

import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const host = '127.0.0.1';
export const config = {
  cloud: { name: 'Cloud UI', directory: 'cloud-ui-g', portOffset: 1, start: '/?route=catalog&restaurant=restaurant-1', role: 'organization_manage' },
  edge: { name: 'Edge UI', directory: 'pos-ui-g', portOffset: 2, start: '/', role: 'cashier' },
  platform: { name: 'Platform UI', directory: 'platform-ui-g', portOffset: 3, start: '/platform-overview', role: 'admin' },
};

export function getPort() {
  const port = Number(process.env.LAB_PORT ?? 4170);
  if (!Number.isInteger(port) || port < 1024 || port > 65532) throw new Error('LAB_PORT must be between 1024 and 65532');
  return port;
}

export function projectRoot(area) {
  return join(root, config[area].directory);
}

export const scenarioIds = new Set([
  'normal', 'slow', 'timeout', 'validation', 'forbidden', 'conflict', 'server-error', 'unavailable',
  'empty', 'large', 'offline', 'reconnect', 'background', 'burst', 'partial', 'out-of-order',
]);

export function safeStart(input, fallback) {
  if (typeof input !== 'string' || !input.startsWith('/') || input.startsWith('//') ||
      /[\\\u0000-\u0020]/.test(input) || input.startsWith('/api/') || input.startsWith('/__lab/')) {
    return fallback;
  }
  return input;
}

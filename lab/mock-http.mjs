import { randomUUID } from 'node:crypto';
import { nativeHostScript } from './native-host.mjs';
import { config, scenarioIds, safeStart } from './config.mjs';

const idleTime = 8 * 60 * 60 * 1000;
const sessionLimit = 200;
const auditLimit = 320;
const failures = {
  validation: [400, 'VALIDATION_ERROR', 'The submitted data is invalid'],
  forbidden: [403, 'FORBIDDEN', 'This operation is forbidden'],
  conflict: [409, 'VERSION_CONFLICT', 'The record has changed'],
  'server-error': [500, 'INTERNAL_ERROR', 'Synthetic server error'],
  unavailable: [503, 'SERVICE_UNAVAILABLE', 'Synthetic service unavailable'],
  offline: [503, 'OFFLINE', 'Synthetic connection unavailable'],
  timeout: [504, 'MOCK_TIMEOUT', 'Synthetic gateway timeout'],
};

function bounded(value, fallback, max) {
  const number = value === null || value === '' || value === undefined ? Number.NaN : Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(0, Math.round(number))) : fallback;
}

function readIdentifier(value, fallback) {
  return typeof value === 'string' && /^[a-zA-Z0-9._-]{1,60}$/.test(value) ? value : fallback;
}

export function readSettings(area, input = {}, old = {}) {
  const current = { ...old, ...input };
  return {
    role: readIdentifier(current.role, config[area].role),
    scenario: scenarioIds.has(current.scenario) ? current.scenario : 'normal',
    dataset: readIdentifier(current.dataset, 'standard'),
    delay: bounded(current.delay, 600, 15000),
    events: bounded(current.events, 10, 1000),
    restaurant: readIdentifier(current.restaurant, 'restaurant-1'),
    locale: ['en', 'ru', 'id'].includes(current.locale) ? current.locale : 'en',
    host: current.host === 'android-webview' ? 'android-webview' : 'browser',
    entitlement: ['full', 'limited', 'none'].includes(current.entitlement) ? current.entitlement : 'full',
    faultPath: typeof current.faultPath === 'string' && /^\/(?:api|platform)\/[\w/.-]*$/.test(current.faultPath) ? current.faultPath : '',
  };
}

export function send(response, status, body, headers = {}) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers });
  response.end(body === undefined || status === 204 ? undefined : JSON.stringify(body));
}

function failure(response, status, code, message) {
  send(response, status, { error: { code, message } });
}

async function bodyOf(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 8 * 1024 * 1024) throw new RangeError('Request exceeds the mock payload limit');
    chunks.push(chunk);
  }
  if (!size) return undefined;
  const bytes = Buffer.concat(chunks);
  return request.headers['content-type']?.includes('application/json') ? JSON.parse(bytes.toString()) : bytes;
}

function requestedSession(request, area) {
  const local = /^([0-9a-f-]{36})\.localhost(?::\d+)?$/i.exec(request.headers.host ?? '');
  if (local) return local[1];
  const prefix = 'pl_lab_' + area + '=';
  const sessionCookie = (request.headers.cookie ?? '').split('; ').find(value => value.startsWith(prefix));
  return sessionCookie?.slice(prefix.length);
}

export function createSessions(modules) {
  const sessions = new Map();
  return {
    open(area, input) {
      for (const [id, session] of sessions) if (session.touched + idleTime < Date.now()) sessions.delete(id);
      if (sessions.size >= sessionLimit) sessions.delete(sessions.keys().next().value);
      const id = randomUUID();
      const settings = readSettings(area, input);
      sessions.set(id, { id, area, settings, state: modules[area].createState(settings), audit: [], touched: Date.now(), index: 0 });
      return sessions.get(id);
    },
    get(id, area) {
      const session = sessions.get(id);
      if (!session || (area && session.area !== area)) return undefined;
      session.touched = Date.now();
      return session;
    },
    update(session, input, reset = false) {
      const previous = session.settings;
      const settings = readSettings(session.area, input, previous);
      session.settings = settings;
      if (reset || ['role', 'dataset', 'restaurant', 'entitlement'].some(key => settings[key] !== previous[key])) {
        session.state = modules[session.area].createState(settings);
        session.index = 0;
        session.audit = [];
      }
      return session;
    },
  };
}

export function mockHttp(area, implementation, sessions) {
  return (req, res, next) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const endpoint = url.pathname;
    if (endpoint === '/__lab/launch' && req.method === 'GET') {
      const session = sessions.get(url.searchParams.get('id'), area) ?? sessions.open(area, Object.fromEntries(url.searchParams));
      const path = safeStart(url.searchParams.get('start'), config[area].start);
      res.writeHead(303, { location: path, 'cache-control': 'no-store',
        'set-cookie': 'pl_lab_' + area + '=' + session.id + '; Path=/; HttpOnly; SameSite=Strict' });
      res.end();
      return;
    }
    const id = requestedSession(req, area);
    if (endpoint === '/__lab/locale.js' && req.method === 'GET') {
      const session = sessions.get(id, area);
      const keys = { cloud: 'myhoreca.cloud.profile.locale', edge: 'mh-pos.locale', platform: 'plice.platform-ui.locale' };
      const key = JSON.stringify(keys[area]);
      const value = JSON.stringify(session?.settings.locale ?? 'en');
      res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' });
      res.end(`try { if (!localStorage.getItem(${key})) localStorage.setItem(${key}, ${value}); } catch {}\n${nativeHostScript(area, session?.settings.host)}`);
      return;
    }
    const api = /^\/(?:api|ws|platform|auth|mobile\/checker)(?:\/|$)/.test(endpoint);
    if (!api && !implementation.isApi?.(endpoint)) return next();
    const session = sessions.get(id, area);
    if (!session) return failure(res, 401, 'LAB_SESSION_MISSING', 'Open this application from the laboratory launcher');
    const method = req.method ?? 'GET';
    const settings = session.settings;
    const context = { method, path: endpoint, query: url.searchParams, headers: req.headers, settings,
      state: session.state, request: req, response: res, getSettings: () => session.settings };
    const tracked = (status, kind) => {
      session.audit.push({ method, path: endpoint, status, kind });
      if (session.audit.length > auditLimit) session.audit.shift();
    };
    void (async () => {
      const scoped = !settings.faultPath || endpoint.startsWith(settings.faultPath);
      if (scoped && (['slow', 'timeout', 'reconnect'].includes(settings.scenario) ||
          (settings.scenario === 'out-of-order' && session.index++ % 2 === 0))) {
        await new Promise(resolve => setTimeout(resolve, settings.delay));
      }
      if (res.destroyed) return;
      const mutate = !['GET', 'HEAD', 'OPTIONS'].includes(method);
      const preset = scoped ? failures[settings.scenario] : undefined;
      if (preset && (mutate || !['validation', 'conflict'].includes(settings.scenario))) {
        tracked(preset[0], 'scenario');
        return failure(res, ...preset);
      }
      if (implementation.stream?.(context)) {
        tracked(200, 'stream');
        return;
      }
      context.body = await bodyOf(req);
      const result = await implementation.handle(context);
      if (res.writableEnded || res.destroyed) return;
      if (!result) {
        tracked(501, 'unhandled');
        return failure(res, 501, 'MOCK_UNHANDLED', `No mock handler for ${method} ${endpoint}`);
      }
      tracked(result.status, 'mock');
      send(res, result.status, result.body, result.headers);
    })().catch(error => {
      if (res.writableEnded || res.destroyed) return;
      const invalid = error instanceof SyntaxError || error instanceof RangeError;
      tracked(invalid ? 400 : 500, 'failure');
      failure(res, invalid ? 400 : 500, invalid ? 'MOCK_BAD_REQUEST' : 'MOCK_HANDLER_ERROR', invalid ? 'Invalid mock payload' : 'The mock handler failed');
    });
  };
}

export function sessionControl(sessions, origins) {
  return (req, res, next) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (!url.pathname.startsWith('/__lab/')) return next();
    if (url.pathname === '/__lab/apps' && req.method === 'GET') {
      return send(res, 200, Object.fromEntries(Object.keys(origins).map(area => [area, {
        name: config[area].name, origin: origins[area], start: config[area].start, role: config[area].role,
      }])));
    }
    if (req.method === 'POST' && !req.headers['content-type']?.includes('application/json')) {
      return failure(res, 415, 'MOCK_BAD_REQUEST', 'Use a JSON request');
    }
    void (async () => {
      if (url.pathname === '/__lab/sessions' && req.method === 'POST') {
        const input = await bodyOf(req);
        if (!input || !Object.hasOwn(origins, input.area)) return failure(res, 400, 'MOCK_BAD_REQUEST', 'Unknown workspace');
        const session = sessions.open(input.area, input.settings);
        return send(res, 201, { id: session.id, settings: session.settings });
      }
      const [, id, action] = /^\/__lab\/sessions\/([^/]+)(?:\/(reset))?$/.exec(url.pathname) ?? [];
      const session = sessions.get(id);
      if (!session) return failure(res, 404, 'MOCK_SESSION_NOT_FOUND', 'Session not found');
      if (req.method === 'POST') sessions.update(session, await bodyOf(req), action === 'reset');
      else if (req.method !== 'GET') return failure(res, 405, 'METHOD_NOT_ALLOWED', 'Unsupported session method');
      send(res, 200, { id, settings: session.settings, audit: session.audit });
    })().catch(() => failure(res, 400, 'MOCK_BAD_REQUEST', 'Invalid session request'));
  };
}

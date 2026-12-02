import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';

const sensitive = new Map([
  ['private key', /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/],
  ['token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{35,}|xox[baprs]-[A-Za-z0-9-]{15,}|AKIA[A-Z0-9]{16}|eyJ[A-Za-z0-9_-]{16,}\.eyJ[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,})\b/],
  ['secret value', /\b(?:api[_-]?key|client[_-]?secret|access[_-]?token|password)\s*[:=]\s*['"][A-Za-z0-9_\-/+=]{20,}['"]/i],
  ['private service address', /\b(?:[a-z0-9-]+\.)*plice\.(?:tech|id)\b|\bmyhoreca\/(?:plice|handbook)\b/i],
  ['private issue reference', /\bPLICE-\d+\b/],
  ['source map', /sourceMappingURL\s*=/],
]);

const forbiddenPath = /(?:^|\/)(?:\.env(?:\.|$)|\.gitmodules$|\.npmrc$|secrets?(?:\/|\.)|(?:cloud|pos)-backend\/|infra\/|\.bb\/|\.forgejo\/)|\.(?:go|db|sqlite3?|map|pem|key|pfx|sql|ovpn)$|(?:^|\/)(?:evidence\.md|provenance\.json|export-manifest\.json)$/i;
const staticFile = /^(?:launcher|cloud|edge|platform)\/(?:index\.html|favicon\.svg|brand\/[a-zA-Z0-9_.-]+\.svg|(?:fonts|licenses)\/[a-zA-Z0-9_.-]+\.(?:woff2?|txt)|assets\/[a-zA-Z0-9_.-]+\.(?:css|js|woff2?))$/;
const errors = [];
const workspaceLinks = new Set(['cloud-ui-g', 'pos-ui-g', 'platform-ui-g']);
const bundledNotoSans = /^(?:cloud-ui-g\/src\/features\/analytics-workspace\/assets\/NotoSans-Regular|cloud\/assets\/NotoSans-Regular-[\w-]+)\.ttf$/;

function scan(path, buffer, label) {
  if (forbiddenPath.test(path)) errors.push(label + ' ' + path + ' · prohibited file');
  const body = buffer.toString('utf8');
  if (buffer.includes(0)) {
    const woff = /\.woff2?$/.test(path) && ['wOF2', 'wOFF'].includes(buffer.subarray(0, 4).toString());
    const noto = bundledNotoSans.test(path) && buffer.subarray(0, 4).equals(Buffer.from([0, 1, 0, 0]));
    if (!woff && !noto) errors.push(label + ' ' + path + ' · unreviewed binary');
    return;
  }
  for (const [rule, pattern] of sensitive) {
    if (path !== 'scripts/verify-publication.mjs' && pattern.test(body)) errors.push(label + ' ' + path + ' · ' + rule);
  }
  if (basename(path) === 'package-lock.json') {
    for (const data of Object.values(JSON.parse(body).packages)) {
      if (data.link === true && workspaceLinks.has(data.resolved)) continue;
      if (data.resolved && !data.resolved.startsWith('https://registry.npmjs.org/')) {
        errors.push(label + ' ' + path + ' · nonpublic package source');
      }
    }
  }
}

function staticAssets(root, path = '') {
  return readdirSync(join(root, path), { withFileTypes: true }).flatMap(item => {
    const name = path ? path + '/' + item.name : item.name;
    if (item.isDirectory()) return staticAssets(root, name);
    if (!item.isFile() || (!staticFile.test(name) && !bundledNotoSans.test(name))) errors.push('build ' + name + ' · unreviewed static asset');
    return item.isFile() ? [name] : [];
  });
}

function gitFiles(args) {
  return execFileSync('git', args, { maxBuffer: 64 * 1024 * 1024 });
}

function scanHistory() {
  const shas = gitFiles(['rev-list', '--all']).toString().trim().split('\n').filter(Boolean);
  for (const sha of shas) {
    for (const entry of gitFiles(['ls-tree', '-rz', sha]).toString().split('\0').filter(Boolean)) {
      const [metadata, path] = entry.split('\t', 2);
      const [mode, type, id] = metadata.split(' ');
      if (type !== 'blob' || mode !== '100644') errors.push(sha.slice(0, 8) + ' ' + path + ' · unsupported Git mode');
      else scan(path, gitFiles(['cat-file', 'blob', id]), sha.slice(0, 8));
    }
  }
  return shas.length;
}

const sources = gitFiles(['ls-files', '-z']).toString().split('\0').filter(Boolean);
if (!sources.length) throw new Error('Stage the source tree before checking publication.');
for (const path of sources) scan(path, readFileSync(path), 'source');
const files = staticAssets('dist');
for (const path of files) scan(path, readFileSync(join('dist', path)), 'build');
for (const area of ['launcher', 'cloud', 'edge', 'platform']) {
  const name = 'dist/' + area + '/index.html';
  const html = readFileSync(name, 'utf8').replaceAll('&#39;', "'");
  if (!html.includes('Content-Security-Policy') || !html.includes("connect-src 'self'")) {
    errors.push(name + ' · missing loopback connection policy');
  }
}
const history = scanHistory();
if (errors.length) {
  console.error([...new Set(errors)].join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Scanned ${sources.length} source files, ${files.length} build assets and ${history} Git commits.`);
}

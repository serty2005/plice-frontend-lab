import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDownRight, ArrowUpRight, Cloud, Monitor, PanelsTopLeft, RotateCcw } from 'lucide-react';
import '@fontsource-variable/onest';
import { datasets, scenarios, sizes } from '../../packages/mock-runtime';
import { launches, type Launch } from '../../lab/tasks/launches';
import './style.css';

const workspaces = {
  cloud: { title: 'Cloud UI', icon: Cloud, description: 'Open the Cloud Manager with a synthetic restaurant.', roles: ['organization_manage', 'reader'] },
  edge: { title: 'Edge UI', icon: Monitor, description: 'Open POS on a synthetic terminal and choose a viewport.', roles: ['cashier', 'manager', 'kitchen'] },
  platform: { title: 'Platform UI', icon: PanelsTopLeft, description: 'Open the Platform workspace for synthetic organizations.', roles: ['admin', 'operator', 'customer'] },
};
type Area = keyof typeof workspaces;
type Product = { name: string; origin: string; start: string; role: string };
type Settings = { role: string; scenario: string; dataset: string; delay: number; events: number; restaurant: string; locale: string; entitlement: string; faultPath: string; host: string };
type Audit = { method: string; path: string; status: number; kind: string };

const params = new URLSearchParams(location.search);
const labVersion = 'lab-v0.3.0';
const firstArea = Object.hasOwn(workspaces, params.get('area') ?? '') ? params.get('area') as Area : undefined;
function initialSettings(area: Area, fromUrl = false): Settings {
  return {
    role: fromUrl ? params.get('role') ?? workspaces[area].roles[0] : workspaces[area].roles[0],
    scenario: fromUrl ? params.get('scenario') ?? 'normal' : 'normal',
    dataset: fromUrl ? params.get('dataset') ?? 'standard' : 'standard',
    delay: fromUrl ? Number(params.get('delay') ?? 600) : 600,
    events: fromUrl ? Number(params.get('events') ?? 10) : 10,
    restaurant: fromUrl ? params.get('restaurant') ?? 'restaurant-1' : 'restaurant-1',
    locale: fromUrl ? params.get('locale') ?? 'en' : 'en',
    entitlement: fromUrl ? params.get('entitlement') ?? 'full' : 'full',
    faultPath: fromUrl ? params.get('faultPath') ?? '' : '',
    host: fromUrl ? params.get('host') ?? 'browser' : 'browser',
  };
}

function Brand() {
  return <a className="lab-brand" href="/" aria-label="Plice Frontend Lab home">
    <span className="lab-mark" aria-hidden="true"><i /><i /><i /></span>
    <span>Plice <span className="lab-brand-sub">Frontend Lab</span></span>
  </a>;
}

async function json<T>(path: string, value?: unknown): Promise<T> {
  const request = value === undefined ? undefined : {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(value),
  };
  const response = await fetch(path, request);
  if (!response.ok) throw new Error('The local mock server could not complete the request.');
  return await response.json() as T;
}

function scenarioUrl(area: Area, settings: Settings, start: string, viewport: keyof typeof sizes, exercise: string) {
  const query = new URLSearchParams({ area, start, viewport, exercise, version: labVersion,
    ...settings, delay: String(settings.delay), events: String(settings.events) });
  return '/?' + query;
}

function App() {
  const [products, setProducts] = useState<Partial<Record<Area, Product>>>({});
  const [area, setArea] = useState<Area | undefined>(firstArea);
  const [settings, setSettings] = useState(() => initialSettings(firstArea ?? 'cloud', !!firstArea));
  const [start, setStart] = useState(params.get('start') ?? '');
  const [session, setSession] = useState<{ id: string; url: string; settings: Settings }>();
  const [revision, setRevision] = useState(0);
  const [viewport, setViewport] = useState<keyof typeof sizes>(() => Object.hasOwn(sizes, params.get('viewport') ?? '') ? params.get('viewport') as keyof typeof sizes : 'full');
  const [audit, setAudit] = useState<Audit[]>();
  const [exercise, setExercise] = useState(params.get('exercise') ?? '');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  useEffect(() => {
    json<Partial<Record<Area, Product>>>('/__lab/apps').then(setProducts).catch((error: Error) => setStatus(error.message));
  }, []);
  const product = area ? products[area] : undefined;
  const preset = viewport === 'full' ? undefined : sizes[viewport];
  function select(key: Area) {
    setArea(key);
    setSettings(initialSettings(key));
    setStart('');
    setExercise('');
    setSession(undefined);
    setAudit(undefined);
    setStatus('');
  }
  function change<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings(old => ({ ...old, [key]: value }));
  }
  async function run(action: 'launch' | 'apply' | 'reset' | 'audit') {
    if (!area || !product) return;
    setBusy(true);
    setStatus('');
    try {
      if (action === 'launch') {
        const { id, settings: opened } = await json<{ id: string; settings: Settings }>('/__lab/sessions', { area, settings });
        const url = new URL('/__lab/launch', product.origin);
        url.hostname = id + '.localhost';
        url.searchParams.set('id', id);
        url.searchParams.set('start', start || product.start);
        setSession({ id, url: url.href, settings: opened });
        setAudit(undefined);
      } else if (session) {
        const path = '/__lab/sessions/' + session.id + (action === 'reset' ? '/reset' : '');
        const result = await json<{ audit: Audit[]; settings: Settings }>(path, action === 'audit' ? undefined : settings);
        if (action !== 'audit') {
          const remount = (['role', 'dataset', 'restaurant', 'entitlement', 'locale', 'host'] as const)
            .some(key => result.settings[key] !== session.settings[key]);
          if (action === 'reset' || remount) setRevision(old => old + 1);
          setSession({ ...session, settings: result.settings });
        }
        if (action === 'audit') setAudit(result.audit);
        if (action === 'apply') setStatus('Test conditions applied.');
        if (action === 'reset') setStatus('The fixture state was restored.');
      }
      history.replaceState(null, '', scenarioUrl(area, settings, start, viewport, exercise));
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'The local mock server could not complete the request.');
    } finally {
      setBusy(false);
    }
  }

  return <div className="lab-workspace">
    <header className="lab-top"><Brand />
      <nav className="lab-switch" aria-label="Workspace">{(Object.keys(workspaces) as Area[]).map(key =>
        <button key={key} type="button" onClick={() => select(key)} aria-current={area === key ? 'page' : undefined}>{workspaces[key].title}</button>
      )}</nav>
      {session && <a className="lab-top-link" href={session.url} target="_blank" rel="noreferrer">Open original app <ArrowUpRight size={15} /></a>}
    </header>
    {!area ? <main className="lab-home-main">
      <div className="lab-intro"><h1>Frontend Lab<span>.</span></h1><p>Choose an original Plice workspace, then configure its local mock environment.</p></div>
      <div className="lab-areas">{(Object.keys(workspaces) as Area[]).map(key => {
        const { title, icon: Icon, description } = workspaces[key];
        return <button className="lab-area" data-area={key} key={key} onClick={() => select(key)}>
          <span className="lab-area-head"><Icon size={28} /><ArrowDownRight size={20} /></span><strong>{title}</strong><span>{description}</span>
        </button>;
      })}</div>
    </main> : <main className="lab-v2-main">
      <h1>{workspaces[area].title}</h1>
      {params.has('version') && params.get('version') !== labVersion && <p role="status">This exercise link belongs to {params.get('version')}. This checkout is {labVersion}.</p>}
      <div className="lab-control-grid">
        <label>Role<select value={settings.role} onChange={event => change('role', event.currentTarget.value)}>
          {workspaces[area].roles.map(role => <option key={role}>{role}</option>)}
        </select></label>
        <label>Scenario<select value={settings.scenario} onChange={event => change('scenario', event.currentTarget.value)}>
          {Object.entries(scenarios).map(([id, title]) => <option key={id} value={id}>{title}</option>)}
        </select></label>
        <label>Dataset<select value={settings.dataset} onChange={event => change('dataset', event.currentTarget.value)}>
          {Object.entries(datasets).map(([id, title]) => <option key={id} value={id}>{title}</option>)}
        </select></label>
        <label>Locale<select value={settings.locale} onChange={event => change('locale', event.currentTarget.value)}>
          <option value="en">English</option><option value="id">Indonesia</option><option value="ru">Русский</option>
        </select></label>
        <label>Delay (ms)<input type="number" min="0" max="15000" value={settings.delay} onChange={event => change('delay', event.currentTarget.valueAsNumber || 0)} /></label>
        <label>Events (per minute)<input type="number" min="0" max="1000" value={settings.events} onChange={event => change('events', event.currentTarget.valueAsNumber || 0)} /></label>
        <label>Restaurant or organization<input className="lab-text" value={settings.restaurant} onChange={event => change('restaurant', event.currentTarget.value)} /></label>
        <label>Entitlements<select value={settings.entitlement} onChange={event => change('entitlement', event.currentTarget.value)}>
          <option value="full">Full</option><option value="limited">Limited</option><option value="none">None</option>
        </select></label>
        <label>Fault path<input className="lab-text" value={settings.faultPath} onChange={event => change('faultPath', event.currentTarget.value)} placeholder="/api/…" /></label>
        <label>Start path<input className="lab-text" value={start} onChange={event => setStart(event.currentTarget.value)} placeholder={product?.start} /></label>
        {area === 'edge' && <label>Host<select value={settings.host} onChange={event => change('host', event.currentTarget.value)}>
          <option value="browser">Browser</option><option value="android-webview">Android browser signal</option>
        </select></label>}
        {area === 'edge' && <label>Viewport<select value={viewport} onChange={event => setViewport(event.currentTarget.value as keyof typeof sizes)}>
          {Object.entries(sizes).map(([id, size]) => <option key={id} value={id}>{size.title}</option>)}
        </select></label>}
      </div>
      <div className="lab-actions">
        <button className="lab-reset" type="button" onClick={() => void run('launch')} disabled={!product || busy}>Launch app</button>
        <button className="lab-reset" type="button" onClick={async () => {
          const url = new URL(scenarioUrl(area, settings, start, viewport, exercise), location.origin);
          history.replaceState(null, '', url);
          try {
            await navigator.clipboard.writeText(url.href);
            setStatus('Scenario link copied.');
          } catch {
            setStatus('Copy the scenario link from the address bar.');
          }
        }}>Copy scenario link</button>
        {session && <>
          <button className="lab-reset" type="button" onClick={() => void run('apply')} disabled={busy}>Apply test conditions</button>
          <button className="lab-reset" type="button" onClick={() => void run('reset')} disabled={busy}><RotateCcw size={14} /> Reset data</button>
          <button className="lab-reset" type="button" onClick={() => void run('audit')} disabled={busy}>Request log</button>
        </>}
      </div>
      {status && <p role="status">{status}</p>}
      {session && <div className="lab-live" key={revision}>
        <iframe title={workspaces[area].title} src={session.url} width={preset?.width ?? '100%'} height={preset?.height ?? 760} />
      </div>}
      {audit && <details open><summary>Mock requests</summary>
        <table className="lab-audit"><thead><tr><th>Method</th><th>Path</th><th>Status</th><th>Result</th></tr></thead>
          <tbody>{audit.map((entry, index) => <tr key={index}><td>{entry.method}</td><td>{entry.path}</td><td>{entry.status}</td><td>{entry.kind}</td></tr>)}</tbody></table>
      </details>}
      <details className="lab-tasks"><summary>Launch catalog</summary>
        <p className="lab-tracks">Two tracks: <strong>Survey</strong> — describe several findings with screen, steps, file and line, why it matters and a direction to improve; <strong>Solution</strong> — take one problem and address it end to end. Each launch states the problem and what good looks like; how to get there is yours to find. See the <a href="https://github.com/serty2005/plice-frontend-lab/blob/main/docs/candidate-guide.md" target="_blank" rel="noreferrer">candidate guide</a>.</p>
        <div className="lab-task-list">{launches.filter(launch => launch.workspace === area).map((launch: Launch) => <article key={launch.id}>
          <strong>{launch.id} · {launch.title}</strong><p className="lab-launch-area">{launch.area}</p>
          {launch.problem && <p className="lab-launch-problem">{launch.problem}</p>}
          {launch.inputs?.length ? <><p className="lab-launch-code">Inputs:</p>
            <ul className="lab-launch-entry">{launch.inputs.map(item => <li key={item}>{item}</li>)}</ul></> : null}
          {launch.brief && <dl className="lab-launch-brief">
            <dt>Problem</dt><dd>{launch.brief.problem}</dd>
            <dt>Input data</dt><dd>{launch.brief.data}</dd>
            <dt>Edge cases</dt><dd><ul>{launch.brief.edgeCases.map(edge => <li key={edge}>{edge}</li>)}</ul></dd>
            <dt>Current behaviour (observed)</dt><dd>{launch.brief.current}</dd>
            <dt>Expected behaviour</dt><dd>{launch.brief.expected}</dd>
            <dt>Improvement criteria</dt><dd><ul>{launch.brief.criteria.map(item => <li key={item}>{item}</li>)}</ul></dd>
          </dl>}
          <p className="lab-launch-code">Actions:</p>
          <ol>{launch.steps.map(step => <li key={step}>{step}</li>)}</ol>
          {launch.edgeCases?.length ? <><p className="lab-launch-code">Edge cases:</p>
            <ul className="lab-launch-entry">{launch.edgeCases.map(item => <li key={item}>{item}</li>)}</ul></> : null}
          {launch.currentBehavior?.length ? <><p className="lab-launch-code">Current behavior:</p>
            <ul className="lab-launch-entry">{launch.currentBehavior.map(item => <li key={item}>{item}</li>)}</ul></> : null}
          {launch.expectedBehavior?.length ? <><p className="lab-launch-code">Expected behavior:</p>
            <ul className="lab-launch-entry">{launch.expectedBehavior.map(item => <li key={item}>{item}</li>)}</ul></> : null}
          {launch.improvementCriteria?.length ? <><p className="lab-launch-code">Improvement criteria:</p>
            <ul className="lab-launch-entry">{launch.improvementCriteria.map(item => <li key={item}>{item}</li>)}</ul></> : null}
          <p className="lab-launch-code">Start in code:</p>
          <ul className="lab-launch-entry">{launch.codeEntry.map(entry => <li key={entry}><code>{entry}</code></li>)}</ul>
          {launch.notes && <p className="lab-launch-note">{launch.notes}</p>}
          <button className="lab-reset" type="button" onClick={() => {
            const { start: path, viewport: size = 'full', ...conditions } = launch.preset;
            const configured = { ...initialSettings(area), ...conditions };
            setSettings(configured);
            setStart(path);
            setViewport(size);
            setExercise(launch.id);
            history.replaceState(null, '', scenarioUrl(area, configured, path, size, launch.id));
          }}>Load launch</button>
        </article>)}</div>
      </details>
    </main>}
  </div>;
}

createRoot(document.getElementById('root')!).render(<App />);

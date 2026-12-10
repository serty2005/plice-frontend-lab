import { useCallback, useEffect, useRef, useState } from 'react';
import { useI18n } from '../../shared/i18n/I18nProvider';
import {
  createWorkflowDraft, getWorkflowCatalog, getWorkflowReceipt, isWorkflowID, isWorkflowOperationID,
  matchesWorkflowDraft, postWorkflowDraft, readWorkflowDraft, type WorkflowCatalog, type WorkflowDraft,
  type WorkflowID, type WorkflowReceipt,
} from './workflowDispatchApi';

type Read<T> = { state: 'loading' | 'error' } | { state: 'ready'; value: T };

function useWorkflowRead<T>(load: () => Promise<T>) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<Read<T>>({ state: 'loading' });
  useEffect(() => {
    let ignore = false;
    setResult({ state: 'loading' });
    void load().then(
      (value) => { if (!ignore) setResult({ state: 'ready', value }); },
      () => { if (!ignore) setResult({ state: 'error' }); },
    );
    return () => { ignore = true; };
  }, [load, version]);
  return { result, reload: () => setVersion((value) => value + 1) };
}

const receiptQuery = 'workflow_operation';

function readLocalDraft(key: string): WorkflowDraft | null | false {
  try {
    const stored = window.sessionStorage.getItem(key);
    return stored === null ? null : readWorkflowDraft(stored);
  } catch {
    return false;
  }
}

function receiptLocation(): string | null {
  const ids = new URLSearchParams(window.location.search).getAll(receiptQuery);
  return ids.length === 1 && isWorkflowOperationID(ids[0]) ? ids[0] : null;
}

function setReceiptLocation(id: string | null) {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set(receiptQuery, id);
  else url.searchParams.delete(receiptQuery);
  window.history.replaceState(window.history.state, '', url);
}

function canResume(catalog: WorkflowCatalog | null, draft: WorkflowDraft, receipt: WorkflowReceipt | null, id: string | null) {
  if (!catalog?.dispatch_enabled || catalog.source_id !== draft.source || catalog.definition_sha !== draft.definition) return false;
  if (id === null) return draft.operation === undefined;
  return receipt?.dispatch_state === 'not_sent' && matchesWorkflowDraft(receipt, draft);
}

/** WorkflowDispatchPanel keeps one exact browser intent and never sends a POST during mount or reload. */
export function WorkflowDispatchPanel({ userID, csrf }: { userID: string; csrf: string }) {
  const { t } = useI18n();
  const key = `plice.workflow-dispatch.v1.${userID}`;
  const [draft, setDraft] = useState(() => readLocalDraft(key));
  const [id, setID] = useState(() => receiptLocation() ?? (draft ? draft.operation ?? null : null));
  const [submitted, setSubmitted] = useState<WorkflowReceipt | null>(null);
  const [choice, setChoice] = useState<WorkflowID | ''>('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const locked = useRef(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const catalogRead = useWorkflowRead(getWorkflowCatalog);
  const catalog = catalogRead.result.state === 'ready' ? catalogRead.result.value : null;
  const readReceipt = useCallback(async () => id && !submitted ? getWorkflowReceipt(id) : null, [id, submitted]);
  const history = useWorkflowRead(readReceipt);
  const receipt = submitted?.operation_id === id ? submitted :
    history.result.state === 'ready' && history.result.value?.operation_id === id ? history.result.value : null;
  const resume = draft && canResume(catalog, draft, receipt, id);
  const available = !id && draft === null && catalog?.dispatch_enabled;
  const ownReceipt = draft && id !== null && draft.operation === id;
  const canClear = id && (!ownReceipt || receipt?.dispatch_state === 'acknowledged' && matchesWorkflowDraft(receipt, draft));
  const bound = draft || (choice && catalog?.source_id && catalog.definition_sha ? {
    workflow: choice, source: catalog.source_id, definition: catalog.definition_sha,
  } : null);

  function clearReceipt() {
    try {
      if (ownReceipt) window.sessionStorage.removeItem(key);
      setReceiptLocation(null);
      if (ownReceipt) setDraft(null);
      setSubmitted(null);
      setID(draft && !ownReceipt ? draft.operation ?? null : null);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  async function submit() {
    if (locked.current || !bound || !confirm || !csrf || (!available && !resume)) return;
    locked.current = true;
    setBusy(true);
    setFailed(false);
    setConfirm(false);
    try {
      const original = draft || createWorkflowDraft(bound.source, bound.workflow, bound.definition);
      // При недоступном sessionStorage запрещаем первый POST, а не выдаём новый ключ.
      window.sessionStorage.setItem(key, JSON.stringify(original));
      setDraft(original);
      const saved = await postWorkflowDraft(original, csrf);
      if (!mounted.current) return;
      setSubmitted(saved);
      setID(saved.operation_id);
      const next = { ...original, operation: saved.operation_id };
      setDraft(next);
      window.sessionStorage.setItem(key, JSON.stringify(next));
      setReceiptLocation(saved.operation_id);
    } catch {
      if (mounted.current) setFailed(true);
    } finally {
      locked.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  return <section className="page" aria-labelledby="workflow-dispatch-title">
    <h2 id="workflow-dispatch-title">{t('workflowDispatch.title')}</h2>
    <p className="card-note">{t('workflowDispatch.hint')}</p>
    {catalogRead.result.state === 'loading' && <p role="status">{t('workflowDispatch.loading')}</p>}
    {catalogRead.result.state === 'error' && <p role="status">{t('workflowDispatch.unavailable')}</p>}
    {catalog?.blocker && <p role="status">{t(`workflowDispatch.${catalog.blocker}`)}</p>}
    <div className="registry-controls">
      <button type="button" className="platform-secondary-action" disabled={busy} onClick={() => { setConfirm(false); catalogRead.reload(); }}>{t('workflowDispatch.refreshCatalog')}</button>
      {available && <label><span>{t('workflowDispatch.choose')}</span><select disabled={busy || confirm} value={choice} onChange={(event) => {
        const value = event.target.value;
        setChoice(isWorkflowID(value) ? value : '');
      }}>
        <option value="">{t('workflowDispatch.select')}</option>
        {catalog.workflows.map((workflow) => <option key={workflow} value={workflow}>{t(`operationsFeed.workflows.${workflow}`)}</option>)}
      </select></label>}
      {!confirm && (available || resume) && <button type="button" className="platform-secondary-action" disabled={!bound || !csrf || busy} onClick={() => setConfirm(true)}>
        {t(resume ? 'workflowDispatch.resume' : 'workflowDispatch.review')}
      </button>}
      {id && <button type="button" className="platform-secondary-action" disabled={busy} onClick={() => { setSubmitted(null); setConfirm(false); history.reload(); }}>{t('workflowDispatch.read')}</button>}
      {canClear && <button type="button" className="platform-secondary-action" disabled={busy} onClick={clearReceipt}>{t('workflowDispatch.close')}</button>}
    </div>
    {confirm && bound && <div className="page" role="group" aria-label={t('workflowDispatch.review')}>
      <p>{t('workflowDispatch.confirm', { workflow: t(`operationsFeed.workflows.${bound.workflow}`) })}</p>
      <dl className="definition-list"><dt>{t('operationsFeed.definition')}</dt><dd><code>{bound.definition}</code></dd></dl>
      <div className="registry-controls">
        <button type="button" className="platform-primary-action" onClick={() => void submit()}>{t('workflowDispatch.submit')}</button>
        <button type="button" className="platform-secondary-action" onClick={() => setConfirm(false)}>{t('workflowDispatch.cancel')}</button>
      </div>
    </div>}
    {draft === false && <p role="status">{t('workflowDispatch.storageUnavailable')}</p>}
    {busy && <p role="status">{t('workflowDispatch.sending')}</p>}
    {failed && <p role="alert">{t('workflowDispatch.retained')}</p>}
    {id && history.result.state === 'error' && !receipt && <p role="status">{t('workflowDispatch.receiptUnavailable')}</p>}
    {draft && !id && !busy && !confirm && <p role="status">{t('workflowDispatch.retained')}</p>}
    {receipt && <WorkflowReceiptDetails receipt={receipt} />}
  </section>;
}

function WorkflowReceiptDetails({ receipt }: { receipt: WorkflowReceipt }) {
  const { t } = useI18n();
  return <>
    <p role="status"><strong>{t(`workflowDispatch.states.${receipt.dispatch_state}`)}</strong> · {t(`operationsFeed.workflows.${receipt.workflow_id}`)}</p>
    <dl className="definition-list">
      <dt>{t('workflowDispatch.operation')}</dt><dd><code>{receipt.operation_id}</code></dd>
      <dt>{t('operationsFeed.fields.run_id')}</dt><dd><code>{receipt.run_id}</code></dd>
      <dt>{t('operationsFeed.definition')}</dt><dd><code>{receipt.definition_sha}</code></dd>
      <dt>{t('workflowDispatch.execution')}</dt><dd>{t('workflowDispatch.executionUnknown')}</dd>
    </dl>
  </>;
}

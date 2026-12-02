import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import ConfirmDialog from '../ui/ConfirmDialog';

type Draft = { dirty: boolean; discard?: () => void };
type Guard = { register: (id: string, draft: Draft | null) => void; hasDrafts: () => boolean; requestNavigation: (action: () => void, onCancel?: () => void) => void };
const GuardContext = createContext<Guard>({ register: () => undefined, hasDrafts: () => false, requestNavigation: (action) => action() });

/** Один guard защищает контекст, вкладки, редакторы и browser history; отмена не меняет draft. */
export function DraftGuardProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n(); const drafts = useRef(new Map<string, Draft>());
  const [pending, setPending] = useState<{ action: () => void; cancel?: () => void } | null>(null);
  const register = useCallback((id: string, draft: Draft | null) => { if (draft) drafts.current.set(id, draft); else drafts.current.delete(id); }, []);
  const hasDrafts = useCallback(() => [...drafts.current.values()].some((draft) => draft.dirty), []);
  const requestNavigation = useCallback((action: () => void, cancel?: () => void) => { if (hasDrafts()) setPending({ action, cancel }); else action(); }, [hasDrafts]);
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => { if (hasDrafts()) { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('beforeunload', beforeUnload); return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [hasDrafts]);
  return <GuardContext.Provider value={{ register, hasDrafts, requestNavigation }}>
    {children}
    <ConfirmDialog open={Boolean(pending)} title={t('workspace.unsavedTitle')} description={t('workspace.unsavedBody')} confirmLabel={t('workspace.discard')} cancelLabel={t('common.cancel')} tone="default"
      onCancel={() => { pending?.cancel?.(); setPending(null); }}
      onConfirm={() => { for (const draft of drafts.current.values()) if (draft.dirty) draft.discard?.(); drafts.current.clear(); const action = pending?.action; setPending(null); action?.(); }} />
  </GuardContext.Provider>;
}

/** Регистрирует только реальное отличие формы от сохранённого снимка. */
export function useDraftGuard(dirty: boolean, onDiscard?: () => void) {
  const { register } = useContext(GuardContext); const id = useId(); const discardRef = useRef(onDiscard); discardRef.current = onDiscard;
  useEffect(() => { register(id, { dirty, discard: () => discardRef.current?.() }); return () => register(id, null); }, [dirty, id, register]);
  // После подтверждённого сохранения переход может начаться до следующего React effect.
  return () => register(id, null);
}

/** Навигационные действия выполняются после явного решения по несохранённой форме. */
export function useNavigationGuard() { return useContext(GuardContext); }

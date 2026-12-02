import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { ApiError } from '../../shared/api/errors';
import { getCapabilities } from './capabilitiesApi';

type CapabilityState = {
  key: string;
  status: 'loading' | 'ready' | 'blocked';
  allowed: readonly string[];
  deadline: number;
  wallDeadline: number;
  started: number;
  wallStarted: number;
};
type CapabilityValue = Pick<CapabilityState, 'status' | 'allowed'> & { refresh: () => void };
const CapabilityContext = createContext<CapabilityValue | null>(null);
const closed = (key: string, status: CapabilityState['status']): CapabilityState => ({ key, status, allowed: [], deadline: 0, wallDeadline: 0, started: 0, wallStarted: 0 });
function isCurrent(state: CapabilityState) {
  if (state.allowed.length === 0) return true;
  const elapsed = performance.now() - state.started;
  const wallElapsed = Date.now() - state.wallStarted;
  return elapsed >= 0 && performance.now() < state.deadline && Date.now() < state.wallDeadline && Math.abs(wallElapsed - elapsed) <= 1_000;
}

/** Серверная проекция пересчитывается при смене сотрудника и ресторана; RBAC применяется отдельно. */
export function CapabilityProvider({ identityKey, restaurantId, children }: { identityKey: string | null; restaurantId: string; children: ReactNode }) {
  const key = JSON.stringify([identityKey, restaurantId]);
  const keyRef = useRef(key); keyRef.current = key;
  const [state, setState] = useState<CapabilityState>(() => closed(key, 'loading'));
  const stateRef = useRef(state); stateRef.current = state;
  const pending = useRef<AbortController | null>(null);
  const expiry = useRef<ReturnType<typeof setTimeout> | null>(null);
  const update = useCallback((value: CapabilityState) => { stateRef.current = value; setState(value); }, []);
  const close = useCallback((status: CapabilityState['status']) => {
    if (expiry.current !== null) clearTimeout(expiry.current);
    expiry.current = null;
    update(closed(key, status));
  }, [key, update]);

  const read = useCallback(async () => {
    if (stateRef.current.key === key && stateRef.current.status === 'ready' && !isCurrent(stateRef.current)) close('blocked');
    if (!identityKey || pending.current) return;
    const controller = new AbortController(); pending.current = controller;
    const started = performance.now(); const wallStarted = Date.now();
    try {
      const projection = await getCapabilities(controller.signal);
      if (controller.signal.aborted || keyRef.current !== key) return;
      const lifetime = Date.parse(projection.valid_until) - Date.parse(projection.server_now);
      const elapsed = performance.now() - started; const wallElapsed = Date.now() - wallStarted;
      if (!Number.isFinite(lifetime) || (projection.allowed.length > 0 && lifetime <= elapsed) || elapsed < 0 || Math.abs(wallElapsed - elapsed) > 1_000) {
        close('blocked'); return;
      }
      const next: CapabilityState = { key, status: 'ready', allowed: projection.allowed, deadline: started + lifetime, wallDeadline: wallStarted + lifetime, started, wallStarted };
      if (expiry.current !== null) clearTimeout(expiry.current);
      expiry.current = projection.allowed.length ? setTimeout(() => { if (keyRef.current === key) close('blocked'); }, Math.min(lifetime - elapsed, 2_147_483_647)) : null;
      update(next);
    } catch (error) {
      if (controller.signal.aborted || keyRef.current !== key) return;
      const previous = stateRef.current;
      const transport = error instanceof ApiError && (error.category === 'network' || error.category === 'timeout');
      const remainsValid = previous.key === key && previous.status === 'ready' && isCurrent(previous);
      if (!transport || !remainsValid) close('blocked');
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }, [close, identityKey, key, update]);

  useEffect(() => {
    pending.current?.abort(); pending.current = null;
    close(identityKey ? 'loading' : 'blocked');
    if (!identityKey) return;
    void read();
    const timer = setInterval(() => { if (document.visibilityState === 'visible') void read(); }, 15_000);
    const heartbeat = setInterval(() => {
      if (stateRef.current.key === key && stateRef.current.status === 'ready' && !isCurrent(stateRef.current)) close('blocked');
    }, 1_000);
    const resume = () => {
      pending.current?.abort(); pending.current = null;
      // Фоновая перепроверка сохраняет действующий snapshot и его исходный таймер.
      if (document.visibilityState === 'visible') void read();
    };
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('pageshow', resume); window.addEventListener('focus', resume);
    return () => {
      clearInterval(timer); clearInterval(heartbeat); document.removeEventListener('visibilitychange', resume); window.removeEventListener('pageshow', resume); window.removeEventListener('focus', resume);
      pending.current?.abort(); pending.current = null;
      if (expiry.current !== null) clearTimeout(expiry.current);
      expiry.current = null;
    };
  }, [close, identityKey, key, read]);

  const current = state.key === key && identityKey && (state.status !== 'ready' || isCurrent(state)) ? state : closed(key, identityKey ? 'loading' : 'blocked');
  return <CapabilityContext.Provider value={{ status: current.status, allowed: current.allowed, refresh: () => { pending.current?.abort(); pending.current = null; close(identityKey ? 'loading' : 'blocked'); void read(); } }}>{children}</CapabilityContext.Provider>;
}

/** Доступность раздела проверяется дополнительно с правами сотрудника и областью. */
export function useCapabilities() {
  const context = useContext(CapabilityContext);
  if (!context) throw new Error('CapabilityProvider is not mounted');
  return context;
}

/** Безопасная browser-проекция текущей BFF-сессии без opaque cookie. */
export interface SessionProfile {
  userId: string;
  email: string;
  emailVerified: boolean;
  name: string;
  csrfToken: string;
  platformAdmin: boolean;
  callerPermissions: string[];
  maintenancePermissions: string[];
}

export type Fetcher = typeof fetch;

const sessionPath = '/platform/bff/v1/session';
const logoutPath = '/platform/bff/v1/logout';

/** getSession читает identity projection, возвращая null для анонимного браузера. */
export async function getSession(fetcher: Fetcher = fetch): Promise<SessionProfile | null> {
  const response = await fetcher(sessionPath, { credentials: 'same-origin' });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error('SESSION_UNAVAILABLE');

  const value: unknown = await response.json();
  if (!isSessionResponse(value)) throw new Error('SESSION_UNAVAILABLE');
  return {
    userId: value.user_id,
    email: value.email,
    emailVerified: value.email_verified,
    name: value.name,
    csrfToken: value.csrf_token,
    platformAdmin: value.platform_admin,
    callerPermissions: value.caller_permissions,
    maintenancePermissions: value.maintenance_permissions ?? [],
  };
}

/** logout завершает server-side BFF session, не раскрывая cookie приложению. */
export async function logout(csrfToken: string, fetcher: Fetcher = fetch): Promise<void> {
  const response = await fetcher(logoutPath, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'X-CSRF-Token': csrfToken },
  });
  if (!response.ok && response.status !== 401) throw new Error('LOGOUT_UNAVAILABLE');
}

type SessionResponse = {
  user_id: string;
  email: string;
  email_verified: boolean;
  name: string;
  csrf_token: string;
  platform_admin: boolean;
  caller_permissions: string[];
  maintenance_permissions?: string[];
};

function isSessionResponse(value: unknown): value is SessionResponse {
  if (!value || typeof value !== 'object') return false;
  const profile = value as Record<string, unknown>;
  return typeof profile.user_id === 'string' && typeof profile.email === 'string' && typeof profile.email_verified === 'boolean' && typeof profile.name === 'string' && typeof profile.csrf_token === 'string'
    && typeof profile.platform_admin === 'boolean'
    && Array.isArray(profile.caller_permissions) && profile.caller_permissions.every((permission) => typeof permission === 'string')
    && (profile.maintenance_permissions === undefined || Array.isArray(profile.maintenance_permissions) && profile.maintenance_permissions.every((permission) => typeof permission === 'string'));
}

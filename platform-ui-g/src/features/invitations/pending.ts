const pendingInvitationKey = 'myhoreca.platform.pending-invitation.v1';
const invitationTokenPattern = /^[A-Za-z0-9_-]{43}$/;

/** capturePendingInvitationToken переносит token из URL fragment в tab-scoped storage и сразу очищает address bar. */
export function capturePendingInvitationToken(): string {
  if (typeof window === 'undefined') return '';
  const fragmentToken = new URLSearchParams(window.location.hash.replace(/^#/, '')).get('invitation') ?? '';
  let pending = invitationTokenPattern.test(fragmentToken) ? fragmentToken : '';
  try {
    if (pending) window.sessionStorage.setItem(pendingInvitationKey, pending);
    const stored = window.sessionStorage.getItem(pendingInvitationKey) ?? '';
    if (invitationTokenPattern.test(stored)) pending = stored;
    else window.sessionStorage.removeItem(pendingInvitationKey);
  } catch {
    // Текущая вкладка ещё может consume fragment token, даже если browser
    // запретил storage; после navigation ссылку потребуется открыть повторно.
  }
  if (fragmentToken || window.location.hash.includes('invitation')) {
    try {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    } catch {
      // Browser history failure не выводится как raw UI error.
    }
  }
  return pending;
}

/** subscribePendingInvitationToken принимает email fragment и в уже открытой вкладке без перезагрузки SPA. */
export function subscribePendingInvitationToken(onToken: (token: string) => void): () => void {
  const capture = () => onToken(capturePendingInvitationToken());
  window.addEventListener('hashchange', capture);
  return () => window.removeEventListener('hashchange', capture);
}

/** clearPendingInvitationToken удаляет tab-scoped token после consume или явного dismiss. */
export function clearPendingInvitationToken(expectedToken?: string) {
  if (typeof window === 'undefined') return;
  try {
    // Ответ предыдущего consume не должен удалить новое приглашение той же вкладки.
    if (expectedToken !== undefined && window.sessionStorage.getItem(pendingInvitationKey) !== expectedToken) return;
    window.sessionStorage.removeItem(pendingInvitationKey);
  } catch {
    // Невозможность очистить уже недоступное storage не раскрывает token UI.
  }
}

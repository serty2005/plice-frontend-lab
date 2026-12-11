import type { Fetcher } from '../session/api';

export type InvitationRole = 'PartnerAdmin' | 'PartnerImplementer' | 'CustomerAdmin' | 'CustomerOperator' | 'CustomerViewer';

export interface CreateInvitationInput {
  email: string;
  role: InvitationRole;
  idempotencyKey: string;
  csrfToken: string;
}
export interface InvitationReceipt {
  invitationID: string;
  email: string;
  role: InvitationRole;
}

/** createInvitation отправляет server-generated link по почте; raw token никогда не входит в browser response. */
export async function createInvitation(organizationID: string, input: CreateInvitationInput, fetcher: Fetcher = fetch): Promise<InvitationReceipt> {
  const response = await fetcher('/platform/invitations/v1/invitations', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': input.csrfToken },
    body: JSON.stringify({ organization_id: organizationID, email: input.email, role: input.role, expires_in_seconds: 7 * 24 * 60 * 60, idempotency_key: input.idempotencyKey }),
  });
  if ([400, 401, 403, 409].includes(response.status)) throw new Error('INVITATION_REJECTED');
  if (!response.ok) throw new Error('INVITATION_DELIVERY_UNAVAILABLE');
  const value: unknown = await response.json();
  if (!isInvitationResponse(value) || value.organization_id !== organizationID || !isInvitationRole(value.role)) throw new Error('INVITATION_DELIVERY_UNAVAILABLE');
  return { invitationID: value.invitation_id, email: value.email, role: value.role };
}

/** consumeInvitation принимает token только из email fragment/sessionStorage и полагается на server-side email/RBAC checks. */
export async function consumeInvitation(token: string, csrfToken: string, fetcher: Fetcher = fetch): Promise<void> {
  const response = await fetcher('/platform/invitations/v1/consume', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
    body: JSON.stringify({ token }),
  });
  if (!response.ok) throw new Error('INVITATION_NOT_AVAILABLE');
}

type InvitationResponse = { invitation_id: string; organization_id: string; email: string; role: string; expires_at: string; delivery_status: string };

function isInvitationResponse(value: unknown): value is InvitationResponse {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return ['invitation_id', 'organization_id', 'email', 'role', 'expires_at'].every((key) => typeof item[key] === 'string') && item.delivery_status === 'sent' && !('token' in item);
}

export function isInvitationRole(role: string): role is InvitationRole {
  return role === 'PartnerAdmin' || role === 'PartnerImplementer' || role === 'CustomerAdmin' || role === 'CustomerOperator' || role === 'CustomerViewer';
}

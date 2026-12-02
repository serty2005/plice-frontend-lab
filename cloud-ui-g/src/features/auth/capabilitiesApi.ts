import { apiBase } from '../../shared/api/client';
import { ApiError, apiErrorFromResponse, invalidResponseApiError, networkApiError } from '../../shared/api/errors';
import { capabilityProjectionSchema } from './schemas';

/** Читает серверное решение gate; не заменяет проверку прав сотрудника. */
export async function getCapabilities(signal?: AbortSignal) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal?.aborted) cancel(); else signal?.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(cancel, 5_000);
  let onAbort = () => {};
  const cancellation = new Promise<never>((_resolve, reject) => {
    onAbort = () => reject(networkApiError(new DOMException('aborted', 'AbortError')));
    if (controller.signal.aborted) onAbort(); else controller.signal.addEventListener('abort', onAbort, { once: true });
  });
  const operation = async () => {
    const response = await fetch(`${apiBase}/license/capabilities`, { credentials: 'include', cache: 'no-store', signal: controller.signal });
    if (controller.signal.aborted) { void response.body?.cancel().catch(() => {}); throw networkApiError(new DOMException('aborted', 'AbortError')); }
    if (!response.ok) { void response.body?.cancel().catch(() => {}); throw apiErrorFromResponse(response, null); }
    const data: unknown = await response.json();
    const parsed = capabilityProjectionSchema.safeParse(data);
    if (!parsed.success) throw invalidResponseApiError();
    return parsed.data;
  };
  try {
    return await Promise.race([operation(), cancellation]);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof SyntaxError) throw invalidResponseApiError();
    throw networkApiError(error);
  } finally {
    clearTimeout(timer); signal?.removeEventListener('abort', cancel); controller.signal.removeEventListener('abort', onAbort);
  }
}

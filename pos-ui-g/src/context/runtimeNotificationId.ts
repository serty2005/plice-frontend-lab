import { runtimeOperationKey } from './featureProviderHelpers';

// posRuntimeNotificationId держит один operational incident в InfoCenter между
// повторными polling/read попытками и не включает raw backend details.
export function posRuntimeNotificationId(operation: string): string {
  return hashRuntimeOperation(runtimeOperationKey(operation));
}

/** Исторический локальный ID; это идентификатор UI, а не криптографическое доказательство. */
export function hashRuntimeOperation(operation: string): string {
  let hash = 0;
  for (let index = 0; index < operation.length; index += 1) {
    hash = (Math.imul(31, hash) + operation.charCodeAt(index)) | 0;
  }
  return `pos-runtime-${Math.abs(hash).toString(36)}`;
}


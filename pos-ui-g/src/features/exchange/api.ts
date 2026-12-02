import type { PosApiClient } from '../../shared/api/client';

export type ExchangeApi = Pick<PosApiClient, 'streamEvents' | 'getSyncStatus' | 'listSyncOutbox' | 'retryFailedOutbox'>;
export const exchangeApi = (client: PosApiClient): ExchangeApi => ({ streamEvents: client.streamEvents, getSyncStatus: client.getSyncStatus, listSyncOutbox: client.listSyncOutbox, retryFailedOutbox: client.retryFailedOutbox });

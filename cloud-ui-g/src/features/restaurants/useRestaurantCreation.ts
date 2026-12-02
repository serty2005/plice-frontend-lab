import { useState } from 'react';
import { ApiError } from '../../shared/api/errors';
import { createRestaurant, type Restaurant } from '../organization';
import { buildCreateRestaurantPayload, type RestaurantFormValues } from './RestaurantForm';

import { emptyCreationAttempt, useCreationAttempt, type CreationAttempt } from './RestaurantCreationProvider';
export type { CreateOutcome } from './RestaurantCreationProvider';

/** Подтверждение POST и чтение списка — независимые исходы одной попытки. */
export function useRestaurantCreation(
  onReload: () => Promise<void | boolean>,
  onCreated: (restaurant: Restaurant) => void,
) {
  const attempt = useCreationAttempt();
  const [, refresh] = useState(0);
  const setOutcome = (outcome: CreationAttempt['outcome']) => {
    attempt.current.outcome = outcome;
    refresh(value => value + 1);
  };
  const reload = async () => {
    if (await onReload() === false) throw new Error('restaurant list unavailable');
    attempt.current.reviewed = true;
    if (attempt.current.created) onCreated(attempt.current.created);
  };
  const create = async (values: RestaurantFormValues) => {
    if (attempt.current.uncertain || attempt.current.created) return;
    try {
      attempt.current.created = await createRestaurant(buildCreateRestaurantPayload(values));
      setOutcome('accepted');
    } catch (cause) {
      attempt.current.uncertain = !creationRejected(cause);
      setOutcome(attempt.current.uncertain ? 'unknown' : 'rejected');
      throw cause;
    }
    await reload();
  };
  const reset = () => {
    // Закрытие/повторное открытие не разрешает POST до успешного чтения списка.
    if (!canResetAttempt(attempt.current)) return;
    attempt.current = emptyCreationAttempt();
    setOutcome('idle');
  };
  return { outcome: attempt.current.outcome, create, reload, reset };
}

function creationRejected(cause: unknown): boolean {
  // Bootstrap может вернуть 5xx уже после INSERT, а битый ответ не подтверждает отказ.
  return cause instanceof ApiError && cause.status >= 400 && cause.status < 500
    && !['INVALID_JSON', 'INVALID_RESPONSE'].includes(cause.code);
}

function canResetAttempt(attempt: CreationAttempt): boolean {
  return attempt.reviewed || (!attempt.uncertain && !attempt.created);
}

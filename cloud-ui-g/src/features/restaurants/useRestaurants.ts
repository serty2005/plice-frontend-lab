import { useCallback, useEffect, useRef, useState } from 'react';
import { listRestaurants } from '../organization';
import { Restaurant } from '../organization';

type RestaurantsStatus = 'idle' | 'loading' | 'ready' | 'blocked';

type UseRestaurantsResult = {
  restaurants: Restaurant[];
  status: RestaurantsStatus;
  error: unknown;
  reload: () => Promise<boolean>;
};

export function useRestaurants(enabled = true): UseRestaurantsResult {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [status, setStatus] = useState<RestaurantsStatus>('idle');
  const [error, setError] = useState<unknown>(null);
  const generation = useRef(0);

  const reload = useCallback(async () => {
    if (!enabled) return false;
    const current = ++generation.current;
    setStatus('loading');
    setError(null);

    try {
      const data = await listRestaurants();
      if (current !== generation.current) return false;
      setRestaurants(data);
      setStatus('ready');
      return true;
    } catch (nextError) {
      if (current !== generation.current) return false;
      setRestaurants([]);
      setStatus('blocked');
      setError(nextError);
      return false;
    }
  }, [enabled]);

  useEffect(() => {
    if (enabled) void reload();
    else { setRestaurants([]); setStatus('idle'); setError(null); }
    return () => { generation.current += 1; };
  }, [enabled, reload]);

  return enabled ? { restaurants, status, error, reload } : { restaurants: [], status: 'idle', error: null, reload };
}

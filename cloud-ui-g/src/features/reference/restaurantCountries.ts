import { useEffect, useState } from 'react';
import { z } from 'zod';
import { request } from '../../shared/api/client';

const restaurantCountriesSchema = z.object({
  country_codes: z.array(z.string().regex(/^[A-Z]{2}$/)),
  default_country_code: z.string().regex(/^(?:[A-Z]{2})?$/),
});

type RestaurantCountries = z.infer<typeof restaurantCountriesSchema>;
type State = { options: RestaurantCountries | null; loading: boolean; failed: boolean };

export function useRestaurantCountries(): State {
  const [state, setState] = useState<State>({ options: null, loading: true, failed: false });
  useEffect(() => {
    const controller = new AbortController();
    request('/restaurant-country-options', restaurantCountriesSchema, { signal: controller.signal }).then(
      (options) => setState({ options, loading: false, failed: false }),
      () => {
        if (!controller.signal.aborted) setState({ options: null, loading: false, failed: true });
      },
    );
    return () => controller.abort();
  }, []);
  return state;
}

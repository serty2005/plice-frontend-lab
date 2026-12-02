import { useEffect, useRef, useState } from "react";
/** Изолированная загрузка dataset; cleanup запрещает ответу старого scope менять экран. */
export function useFinanceData<T>(
  key: string,
  enabled: boolean,
  load: (signal: AbortSignal) => Promise<T>,
) {
  const loader = useRef(load);
  loader.current = load;
  const [value, setValue] = useState<{
    key: string;
    data: T | null;
    error: unknown;
    loading: boolean;
  }>({ key, data: null, error: null, loading: enabled });
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setValue({ key, data: null, error: null, loading: enabled });
    if (enabled)
      void loader
        .current(controller.signal)
        .then((data) => {
          if (active) setValue({ key, data, error: null, loading: false });
        })
        .catch((error) => {
          if (active) setValue({ key, data: null, error, loading: false });
        });
    return () => {
      active = false;
      controller.abort();
    };
  }, [key, enabled, revision]);
  return {
    ...(value.key === key
      ? value
      : { data: null, error: null, loading: enabled }),
    reload: () => setRevision((v) => v + 1),
  };
}

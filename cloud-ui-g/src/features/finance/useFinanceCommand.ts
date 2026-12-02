import { useEffect, useRef, useState } from "react";
import type { z } from "zod";
import { financeCommand } from "./api";

/** Повтор одного намерения сохраняет key; поздний ответ прежнего scope не меняет UI. */
export function useFinanceCommand(scope: string) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const busy = useRef(false);
  const current = useRef(scope);
  current.current = scope;
  const mounted = useRef(true);
  const attempt = useRef<{ fingerprint: string; key: string } | null>(null);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    attempt.current = null;
    busy.current = false;
    setPending(false);
    setError(null);
  }, [scope]);
  async function run<T>(
    path: string,
    method: "POST" | "PATCH" | "PUT",
    body: Record<string, unknown>,
    schema: z.ZodType<T>,
  ): Promise<T | null> {
    if (busy.current) return null;
    const own = scope;
    const isCurrent = () => mounted.current && current.current === own;
    const fingerprint = JSON.stringify([path, method, body]);
    if (attempt.current?.fingerprint !== fingerprint)
      attempt.current = {
        fingerprint,
        key: Array.from(crypto.getRandomValues(new Uint8Array(24)), (value) =>
          value.toString(16).padStart(2, "0"),
        ).join(""),
      };
    const key = attempt.current.key;
    busy.current = true;
    setPending(true);
    setError(null);
    try {
      const result = await financeCommand(path, method, body, schema, key);
      if (!isCurrent()) return null;
      attempt.current = null;
      return result;
    } catch (cause) {
      if (isCurrent()) setError(cause);
      return null;
    } finally {
      if (isCurrent()) {
        busy.current = false;
        setPending(false);
      }
    }
  }
  return { run, pending, error, clearError: () => setError(null) };
}

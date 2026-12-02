import { useCallback, useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';

/** Сообщение появляется после подтверждённой операции и очищается при unmount. */
export function useToast() {
  const [message, setMessage] = useState<string | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timeoutRef.current), []);

  const showToast = useCallback((next: string, durationMs = 2200) => {
    setMessage(next);
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setMessage(null), durationMs);
  }, []);

  return { toastMessage: message, showToast };
}

type ToastProps = { message: string | null };

export default function Toast({ message }: ToastProps) {
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="ui-toast"
    >
      <Check className="h-4 w-4 text-pos-success" aria-hidden="true" />
      {message}
    </div>
  );
}

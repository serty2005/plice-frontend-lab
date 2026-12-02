import { useEffect, type RefObject } from 'react';

const focusable = 'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]';

/** Фокус остаётся в верхнем диалоге, включая его экранную клавиатуру и portal выбора. */
export function useDialogFocus(open: boolean, ref: RefObject<HTMLElement | null>, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = ref.current;
    const controls = () => {
      const keyboard = document.getElementById('touch-keyboard-panel');
      return [dialog, keyboard].flatMap((root) => root ? [...root.querySelectorAll<HTMLElement>(focusable)] : [])
        .filter((element) => element.getClientRects().length > 0 && !element.closest('[hidden],fieldset:disabled'));
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || document.querySelector('[data-popover-open="true"]')) return;
      if ([...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].at(-1) !== dialog) return;
      // Escape сначала закрывает клавиатуру; финансовый владелец решает, допустимо ли закрыть диалог.
      if (event.key === 'Escape' && !document.getElementById('touch-keyboard-panel')) { event.preventDefault(); onClose(); }
      if (event.key !== 'Tab' || !dialog) return;
      const items = controls(); const first = items[0]; const last = items.at(-1);
      if (!first) { event.preventDefault(); dialog.focus(); return; }
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !items.includes(active as HTMLElement))) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && (active === last || !items.includes(active as HTMLElement))) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', onKeyDown);
    queueMicrotask(() => { if (dialog?.isConnected) dialog.focus(); });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (previous?.isConnected) previous.focus();
    };
  }, [open, ref, onClose]);
}

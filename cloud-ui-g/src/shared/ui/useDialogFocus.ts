import { useEffect, type RefObject } from 'react';

const focusable = 'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [tabindex="0"]';
let openDialogs = 0;
let previousOverflow = '';

/** Диалог удерживает фокус и возвращает его инициатору; вложенный portal имеет свой слой. */
export function useDialogFocus(open: boolean, ref: RefObject<HTMLElement | null>, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = ref.current;
    // Вложенное подтверждение не должно разблокировать страницу под родительской модалкой.
    if (openDialogs++ === 0) { previousOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'; }
    // Tab следует DOM-порядку, независимо от объединения групп CSS-селектора.
    const focusableControls = () => dialog ? Array.from(dialog.querySelectorAll<HTMLElement>('*')).filter((element) => {
      const closedDetails = element.closest('details:not([open])');
      return element.matches(focusable) && !element.hidden && !element.closest('[hidden],fieldset:disabled')
        && (!closedDetails || element === closedDetails.querySelector('summary'))
        && getComputedStyle(element).visibility !== 'hidden' && getComputedStyle(element).display !== 'none';
    }) : [];
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || document.querySelector('[data-popover-open="true"]')) return;
      const topDialog = [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].at(-1);
      if (topDialog !== dialog) return;
      if (event.key === 'Escape') { event.preventDefault(); onClose(); }
      if (event.key !== 'Tab' || !dialog) return;
      const controls = focusableControls();
      const first = controls[0]; const last = controls.at(-1);
      if (!first) { event.preventDefault(); dialog.focus(); return; }
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', onKeyDown);
    queueMicrotask(() => {
      if (!dialog?.isConnected) return;
      const controls = focusableControls();
      (controls.find((element) => element.matches('input,select,textarea')) ?? controls[0] ?? dialog).focus();
    });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (--openDialogs === 0) document.body.style.overflow = previousOverflow;
      if (previous?.isConnected) previous.focus();
    };
  }, [open, ref, onClose]);
}

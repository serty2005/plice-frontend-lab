import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/** Меню у указателя остаётся в viewport и поддерживает клавиатуру без изменения маршрута. */
export default function ContextMenu({ x, y, onClose, children }: { x: number; y: number; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null); const closeRef = useRef(onClose); closeRef.current = onClose;
  const [position, setPosition] = useState({ x, y });
  useLayoutEffect(() => {
    const node = ref.current; if (!node) return;
    const previous = document.activeElement as HTMLElement | null;
    setPosition({ x: Math.max(8, Math.min(x, innerWidth - node.offsetWidth - 8)), y: Math.max(8, Math.min(y, innerHeight - node.offsetHeight - 8)) });
    const options = () => [...node.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]; options()[0]?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Tab') { event.preventDefault(); closeRef.current(); return; }
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
        event.preventDefault(); const items = options(); const current = items.indexOf(document.activeElement as HTMLButtonElement);
        const index = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (current + (event.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length;
        items[index]?.focus();
      }
    };
    const outside = (event: PointerEvent) => { if (!node.contains(event.target as Node)) closeRef.current(); };
    document.addEventListener('keydown', key); document.addEventListener('pointerdown', outside);
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', outside); if (previous?.isConnected) previous.focus(); };
  }, [x, y]);
  return <div ref={ref} role="menu" className="ui-popover fixed z-50 w-56 p-1" style={{ left: position.x, top: position.y }} onClick={(event) => event.stopPropagation()}>{children}</div>;
}

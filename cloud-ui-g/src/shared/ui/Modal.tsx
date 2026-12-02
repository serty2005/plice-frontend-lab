import { useCallback, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { IconButton } from './Button';
import { useDialogFocus } from './useDialogFocus';

type ModalProps = { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; width?: 'sm' | 'md' | 'lg' | 'xl'; closeLabel: string };

const widths = { sm: 440, md: 560, lg: 800, xl: 1040 };

/** Центральный редактор сохраняет draft guard владельца и удерживает действия в пределах viewport. */
export default function Modal({ open, onClose, title, children, footer, width = 'md', closeLabel }: ModalProps) {
  const ref = useRef<HTMLDivElement>(null); const closeRef = useRef(onClose); closeRef.current = onClose;
  const close = useCallback(() => closeRef.current(), []); const titleId = useId();
  useDialogFocus(open, ref, close);
  if (!open) return null;
  return <div role="presentation" onClick={onClose} className="ui-dialog-backdrop">
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={(event) => event.stopPropagation()} className="ui-dialog" style={{ width: `min(${widths[width]}px,100%)` }}>
      <div className="ui-dialog-header"><h2 id={titleId}>{title}</h2><IconButton icon={X} label={closeLabel} variant="ghost" onClick={onClose} /></div>
      <div className="ui-dialog-body">{children}</div>
      {footer ? <div className="ui-dialog-footer">{footer}</div> : null}
    </div>
  </div>;
}

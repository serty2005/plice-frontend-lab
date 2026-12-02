import { useRef, useState } from 'react';
import { Info } from 'lucide-react';
import Popover from './Popover';

/** Пояснение доступно по hover, фокусу и нажатию, включая touch. */
export default function InfoTip({ text, label = text }: { text: string; label?: string }) {
  const ref = useRef<HTMLButtonElement>(null); const [open, setOpen] = useState(false);
  return <span className="ui-info-tip" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
    <button ref={ref} type="button" aria-label={label} aria-expanded={open} onFocus={() => setOpen(true)} onClick={() => setOpen((value) => !value)}><Info className="h-3.5 w-3.5" /></button>
    <Popover open={open} anchorRef={ref} onClose={() => setOpen(false)} role="tooltip" className="ui-popover max-w-sm px-3 py-2 text-xs">{text}</Popover>
  </span>;
}

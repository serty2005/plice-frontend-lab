import { useEffect, useRef } from 'react';
export type TabItem = { id: string; label: string; disabled?: boolean; title?: string };
type Props = { tabs: TabItem[]; activeId: string; onChange: (id: string) => void };

/** Стрелки/Home/End перемещают активную вкладку; overflow ограничен tablist. */
export default function Tabs({ tabs, activeId, onChange }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (ref.current?.contains(document.activeElement)) ref.current.querySelector<HTMLButtonElement>(`[data-tab-id="${activeId}"]`)?.focus(); }, [activeId]);
  return <div ref={ref} role="tablist" className="ui-tabs" onKeyDown={(event) => {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    const enabled = tabs.filter((tab) => !tab.disabled); const current = Math.max(0, enabled.findIndex((tab) => tab.id === activeId));
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? enabled.length-1 : (current+(event.key === 'ArrowRight' ? 1 : -1)+enabled.length)%enabled.length;
    const next = enabled[index]; if (!next) return; event.preventDefault(); onChange(next.id);
  }}>
    {tabs.map((tab) => <button key={tab.id} data-tab-id={tab.id} type="button" role="tab" tabIndex={tab.id === activeId ? 0 : -1} aria-selected={tab.id === activeId} disabled={tab.disabled} title={tab.title} onClick={() => onChange(tab.id)} className="ui-tab disabled:opacity-40">{tab.label}</button>)}
  </div>;
}

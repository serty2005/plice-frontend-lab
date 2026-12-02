import { useEffect, useRef, useState } from 'react';
import { BarChart3, BookOpen, Building2, ChevronDown, ChevronRight, ClipboardList, KeyRound, Percent, Printer, RefreshCw, Settings2, ShieldCheck, Truck, Users, Warehouse, Ban, Link2, Network } from 'lucide-react';
import type { NavigationGroup } from './navigation';
import type { CloudRouteId } from './routes';
import { useI18n } from '../shared/i18n/I18nProvider';

type Props = { items: NavigationGroup[]; activeRouteId: CloudRouteId; isRestaurantSelected: boolean; isOpen: boolean; onNavigate: (route: CloudRouteId) => void; onClose?: () => void };
const icons: Record<CloudRouteId, typeof BarChart3> = { finance: ClipboardList, dashboard: BarChart3, reports: BarChart3, 'stop-list': Ban, delivery: Truck, catalog: ClipboardList, 'pricing-taxes': Percent, inventory: Warehouse, recipes: BookOpen, suppliers: Truck, 'staff-permissions': Users, roles: ShieldCheck, 'platform-access': Link2, restaurants: Building2, 'delivery-server': Network, references: Settings2, 'receipt-templates': Printer, 'edge-sync': RefreshCw, licenses: KeyRound };

/** Навигация не выбирает restaurant context; отсутствие контекста объясняется на целевой странице. */
export default function Sidebar({ items, activeRouteId, isOpen, onNavigate, onClose }: Props) {
 const { t } = useI18n(); const [collapsed, setCollapsed] = useState(new Set(['system'])); const ref = useRef<HTMLElement>(null); const closeRef = useRef(onClose); closeRef.current = onClose;
 useEffect(() => {
  if (!isOpen) return;
  const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const key = (event: KeyboardEvent) => { if (event.key === 'Escape') closeRef.current?.(); };
  window.addEventListener('keydown',key); queueMicrotask(() => ref.current?.querySelector<HTMLButtonElement>('button[aria-current="page"]')?.focus());
  return () => { window.removeEventListener('keydown',key); previous?.focus(); };
 },[isOpen]);
 return <aside ref={ref} className="ui-sidebar" data-open={isOpen} aria-label={t('workspace.navigation')}>
  <nav>{items.map((group) => { const active = group.children.some((item) => item.route.id === activeRouteId); const expanded = active || !collapsed.has(group.id); return <section className="ui-nav-group" key={group.id}>
   {group.collapsible ? <button type="button" className="ui-nav-title" aria-expanded={expanded} onClick={() => setCollapsed((current) => { const next = new Set(current); if (next.has(group.id)) next.delete(group.id); else next.add(group.id); return next; })}>{expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}{t(group.labelKey)}</button> : <p className="ui-nav-title">{t(group.labelKey)}</p>}
   {expanded ? <ul>{group.children.map((item) => { const Icon = icons[item.route.id]; return <li key={item.route.id}><button type="button" className="ui-nav-item" aria-current={item.route.id === activeRouteId ? 'page' : undefined} onClick={() => onNavigate(item.route.id)}><Icon className="h-4 w-4" /><span>{t(item.labelKey)}</span></button></li>; })}</ul> : null}
  </section>; })}</nav>
 </aside>;
}

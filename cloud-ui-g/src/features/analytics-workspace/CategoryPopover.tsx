import { useEffect, useRef, useState } from 'react';
import type { DetailNode, Metric } from './demoModel';
import { useAnalyticsLabels } from './presentation';

export type PopoverSelection = {
  node: DetailNode;
  metric: Metric;
  color: string;
  total: bigint;
  trigger: Element;
  left: number;
  top: number;
  context?:string;
  title?:string;
};

/** Удаляем только промежуточную обёртку меню: позиции видны сразу. */
function contents(node: DetailNode) {
  const only = node.children.length === 1 ? node.children[0] : null;
  return only?.label === 'menuGroup' ? only.children : node.children;
}

export default function CategoryPopover({ selection, onClose, onEnter, onLeave }: {
  selection: PopoverSelection;
  onClose: () => void;
  onEnter: () => void;
  onLeave: () => void;
}) {
  const { t, money, percent } = useAnalyticsLabels();
  const [detail, setDetail] = useState<DetailNode | null>(null);
  const summaryRef = useRef<HTMLElement | null>(null);
  const detailRef = useRef<HTMLElement | null>(null);
  const detailTrigger = useRef<HTMLButtonElement | null>(null);
  const dismissDetail = () => {
    setDetail(null);
    detailTrigger.current?.focus();
  };
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      if (detail) dismissDetail(); else onClose();
    };
    document.addEventListener('keydown', escape, true);
    return () => document.removeEventListener('keydown', escape, true);
  });
  const rows = contents(selection.node);
  const title = selection.title ?? t(selection.node.label);
  return <div className={"aw-popovers "+(detail?"has-detail":"")} data-ring-popovers onPointerEnter={onEnter}
    style={{ '--aw-popup-left': selection.left + 'px', '--aw-popup-top':selection.top+'px', '--aw-active': selection.color } as React.CSSProperties}>
    <section className="aw-category-popup" data-category-popup ref={summaryRef} role="dialog" aria-label={title} onPointerEnter={onEnter} onPointerLeave={onLeave} onClick={event=>{if(detail&&event.target instanceof Element&&!event.target.closest('button'))dismissDetail();}}>
      <header><div><h3>{title}{selection.context?<small className="aw-inspection-period">{selection.context}</small>:null}</h3><span>{money(selection.node.amount)} <small>· {percent(selection.total ? Number(selection.node.amount * 10000n / selection.total) / 100 : null)}</small></span></div><button className="aw-popup-close" aria-label={t('close')} onClick={onClose}>×</button></header>
      <ul>{rows.map(row => <li key={row.id}><button aria-haspopup="dialog" aria-expanded={detail?.id === row.id}
        onClick={event => {
          event.stopPropagation();
          detailTrigger.current = event.currentTarget;
          setDetail(row);
          requestAnimationFrame(() => detailRef.current?.focus({ preventScroll: true }));
        }}><span>{t(row.label)}</span><b>{money(row.amount)}</b><span aria-hidden="true">›</span></button></li>)}</ul>
      {!rows.length ? <p>{t('empty')}</p> : null}
    </section>
    {detail ? <section className="aw-category-popup aw-category-explanation" data-category-explanation ref={detailRef} tabIndex={-1} role="dialog" aria-label={t(detail.label)} onPointerEnter={onEnter} onPointerLeave={onLeave}>
      <header><div><h3>{t(detail.label)}</h3><span>{money(detail.amount)}</span></div><button className="aw-popup-close" aria-label={t('close')} onClick={dismissDetail}>×</button></header>
      <Explanation node={detail}/>
    </section> : null}
  </div>;
}

function Explanation({ node }: { node: DetailNode }) {
  const { t, money, locale } = useAnalyticsLabels();
  const quantity=(value:string)=>new Intl.NumberFormat(locale,{maximumFractionDigits:3}).format(Number(value));
  return <div className="aw-explanation-content">
    <p>{t(node.description ?? 'costDescription')}</p>
    {node.stock?.length ? <table className="aw-ingredient-table"><thead><tr><th>{t(node.stock[0].kind==='material'?'categories.materials':'ingredient')}</th><th>{t('consumption')}</th><th>{t('balance')}</th></tr></thead><tbody>{node.stock.map(stock=><tr key={stock.id}><td>{t((stock.kind==='material'?'materials.':'ingredientsNames.')+stock.id)}</td><td>{quantity(stock.consumed)} {t('units.'+stock.unit)}</td><td>{quantity(stock.quantity)} {t('units.'+stock.unit)}</td></tr>)}</tbody></table> : null}
    {contents(node).map(child => <details key={child.id}><summary><span>{t(child.label)}</span><b>{money(child.amount)}</b></summary><Explanation node={child}/></details>)}
  </div>;
}

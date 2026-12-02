import type { MouseEvent, ReactNode } from 'react';

/** AppLink — обычная ссылка с client-side переходом; модификаторы и средняя кнопка открывают новую вкладку браузером. */
export function AppLink({ to, onNavigate, className, children, ...rest }: { to: string; onNavigate: (path: string) => void; className?: string; children: ReactNode; 'aria-label'?: string; 'aria-current'?: 'page' }) {
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNavigate(to);
  };
  return <a href={to} className={className} onClick={onClick} {...rest}>{children}</a>;
}

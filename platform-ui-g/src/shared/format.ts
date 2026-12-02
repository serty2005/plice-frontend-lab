/** formatDate показывает дату в локали интерфейса; нераспознанное значение скрывается. */
export function formatDate(locale: string, value: string, withTime = false): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(locale, withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }).format(date);
}

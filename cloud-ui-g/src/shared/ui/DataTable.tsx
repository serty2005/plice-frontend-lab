import type { MouseEvent, ReactNode } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { IconButton } from './Button';

export type SortDirection = 'asc' | 'desc';

export type DataTableColumn<Row> = {
  key: string;
  header: string;
  align?: 'left' | 'right';
  sortable?: boolean;
  render: (row: Row) => ReactNode;
};

type DataTableProps<Row> = {
  columns: DataTableColumn<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  emptyLabel: string;
  sorts?: { key: string; direction: SortDirection }[];
  sortKey?: string;
  sortDirection?: SortDirection;
  onSort?: (key: string) => void;
  onRowClick?: (row: Row) => void;
  onRowContextMenu?: (row: Row, event: MouseEvent<HTMLTableRowElement>) => void;
  isRowSelected?: (row: Row) => boolean;
};

// Единый список — заменяет три параллельных паттерна (настоящий <table>, CSS-grid карточек,
// <li>-список), которые сегодня сосуществуют в разных фичах. Сортировка/пагинация опциональны:
// столбец без sortable просто не кликабелен, Pagination подключается снаружи по необходимости.
export default function DataTable<Row>({
  columns,
  rows,
  rowKey,
  emptyLabel,
  sortKey,
  sorts,
  sortDirection,
  onSort,
  onRowClick,
  onRowContextMenu,
  isRowSelected,
}: DataTableProps<Row>) {
  return (
    <div className="ui-table-wrap">
      <table className="ui-table">
        <thead>
          <tr className="border-b border-pos-border bg-pos-surface-raised">
            {columns.map((column) => <TableColumnHeader key={column.key} column={column} sorts={sorts} sortKey={sortKey} sortDirection={sortDirection} onSort={onSort} />)}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="text-center text-pos-text-muted">
                {emptyLabel}
              </td>
            </tr>
          ) : (
            rows.map((row) => {
              const selected = Boolean(isRowSelected?.(row));
              return (
                <tr
                  key={rowKey(row)}
                  tabIndex={onRowClick ? 0 : undefined}
                  onClick={onRowClick ? (event) => { if (!(event.target as HTMLElement).closest('button,input,select,textarea,a')) onRowClick(row); } : undefined}
                  onKeyDown={onRowClick ? (event) => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onRowClick(row); } } : undefined}
                  onContextMenu={onRowContextMenu ? (event) => onRowContextMenu(row, event) : undefined}
                  aria-selected={isRowSelected ? selected : undefined}
                  className={`border-b border-pos-surface-raised last:border-b-0 ${
                    onRowClick ? 'cursor-pointer hover:bg-pos-surface-raised' : ''
                  } ${selected ? 'bg-pos-accent-soft' : ''}`}
                >
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={`text-pos-text-primary ${
                        column.align === 'right' ? 'ui-number' : ''
                      }`}
                    >
                      {column.render(row)}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

type HeaderProps<Row> = Pick<
  DataTableProps<Row>,
  "sorts" | "sortKey" | "sortDirection" | "onSort"
> & { column: DataTableColumn<Row> };
/** Приоритет tuple видим в заголовке; aria-sort задаёт направление только первого ключа. */
function columnSort<Row>({
  column,
  sorts,
  sortKey,
  sortDirection,
}: HeaderProps<Row>) {
  const order = sorts?.findIndex((sort) => sort.key === column.key) ?? -1;
  const sorted = Boolean(
    column.sortable && (order >= 0 || sortKey === column.key),
  );
  const direction = order >= 0 ? sorts![order].direction : sortDirection;
  return { sorted, direction, priority: sorts ? order + 1 : 0 };
}
function sortAria(
  sorted: boolean,
  direction: SortDirection | undefined,
  priority: number,
): "ascending" | "descending" | "other" | "none" {
  if (!sorted) return "none";
  if (priority > 1) return "other";
  return direction === "asc" ? "ascending" : "descending";
}
function TableColumnHeader<Row>(props: HeaderProps<Row>) {
  const { column, onSort } = props;
  const { sorted, direction, priority } = columnSort(props);
  return (
    <th
      aria-sort={
        column.sortable ? sortAria(sorted, direction, priority) : undefined
      }
      className={`whitespace-nowrap ${column.align === "right" ? "ui-number" : "text-left"} ${column.sortable ? "cursor-pointer select-none" : ""}`}
    >
      {column.sortable && onSort ? (
        <button
          type="button"
          onClick={() => onSort(column.key)}
          className="inline-flex items-center gap-1 bg-transparent"
        >
          {column.header}
          {sorted ? (
            <span aria-hidden="true">
              {direction === "asc" ? "↑" : "↓"}
              {priority || ""}
            </span>
          ) : null}
        </button>
      ) : (
        column.header
      )}
    </th>
  );
}

type PaginationProps = {
  offset: number;
  limit: number;
  rowCount: number;
  onPrev: () => void;
  onNext: () => void;
  previousLabel: string;
  nextLabel: string;
  rangeLabel: (fromInclusive: number, toExclusive: number) => string;
  disabled?: boolean;
};

// Обобщённая версия единственного прецедента пагинации в проекте (ReportsPage.tsx):
// та же эвристика hasNext = rowCount === limit, т.к. backend не отдаёт total count.
export function Pagination({
  offset,
  limit,
  rowCount,
  onPrev,
  onNext,
  previousLabel,
  nextLabel,
  rangeLabel,
  disabled,
}: PaginationProps) {
  const hasNext = rowCount === limit;
  return (
    <div className="flex items-center justify-between pt-3">
      <span className="text-xs text-pos-text-muted [font-variant-numeric:tabular-nums]">
        {rowCount === 0 ? 0 : rangeLabel(offset, offset + rowCount)}
      </span>
      <div className="flex gap-1.5">
        <IconButton icon={ArrowLeft} label={previousLabel} onClick={onPrev} disabled={disabled || offset === 0} />
        <IconButton icon={ArrowRight} label={nextLabel} onClick={onNext} disabled={disabled || !hasNext} />
      </div>
    </div>
  );
}

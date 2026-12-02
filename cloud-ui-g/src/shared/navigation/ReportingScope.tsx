import { createContext, useContext, useState } from "react";

/** Адресуемые фильтры отчётов, без черновиков и командных payload. */
export type ReportingScope = {
  dateFrom?: string;
  dateTo?: string;
  asOf?: string;
  salesPoint?: string;
  currency?: string;
  legalEntity?: string;
  document?: string;
  expenseSort?: string;
  analyticsLocation?: string;
};
export const ReportingScopeContext = createContext<{
  scope: ReportingScope;
  onChange: (patch: ReportingScope) => void;
} | null>(null);
/** Shell использует URL/history; standalone fixtures сохраняют локальный scope. */
export function useReportingScope(today: string) {
  const addressed = useContext(ReportingScopeContext);
  const [local, setLocal] = useState<ReportingScope>({});
  const scope = addressed?.scope ?? local;
  return {
    ...scope,
    dateFrom: scope.dateFrom || today,
    dateTo: scope.dateTo || today,
    set: (patch: ReportingScope) =>
      addressed
        ? addressed.onChange(patch)
        : setLocal((current) => ({ ...current, ...patch })),
  };
}

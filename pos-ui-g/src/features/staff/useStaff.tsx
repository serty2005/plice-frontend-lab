import { createContext, useContext, type ReactNode } from 'react';

import type { EmployeeShift } from '../../types';

type CommandResult = { success: boolean; errorKey?: string };

/** Shift state and commands owned by the staff feature. */
export type StaffContextValue = {
  closeEmployeeShift: () => Promise<void>;
  currentOperator: EmployeeShift | null;
  employeeShifts: EmployeeShift[];
  openEmployeeShift: () => Promise<CommandResult>;
};

const StaffContext = createContext<StaffContextValue | undefined>(undefined);

/** Provides staff state to the shift and shell workflows. */
export function StaffProvider({ value, children }: { value: StaffContextValue; children: ReactNode }) {
  return <StaffContext.Provider value={value}>{children}</StaffContext.Provider>;
}

/** Returns the staff feature's shift read model and commands. */
export function useStaff(): StaffContextValue {
  const context = useContext(StaffContext);
  if (!context) throw new Error('useStaff must be used within a StaffProvider');
  return context;
}

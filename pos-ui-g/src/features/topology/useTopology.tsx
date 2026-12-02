import { createContext, useContext, type ReactNode } from 'react';

import type { FloorPlan, FloorSection, Table } from '../../types';

/** Read model for floorPlans, tables and the active operational location. */
export type TopologyContextValue = {
  floorPlans: FloorPlan[];
  tables: Table[];
  sections: FloorSection[];
  activeSectionId: string;
  setActiveSectionId: (id: string) => void;
  activeFloorPlanId: string;
  setActiveFloorPlanId: (id: string) => void;
  selectedTableId: string | null;
  setSelectedTableId: (id: string | null) => void;
};

const TopologyContext = createContext<TopologyContextValue | undefined>(undefined);

/** Provides topology read models to feature consumers. */
export function TopologyProvider({ value, children }: { value: TopologyContextValue; children: ReactNode }) {
  return <TopologyContext.Provider value={value}>{children}</TopologyContext.Provider>;
}

/** Returns local floorPlans, tables and the operator's current selection. */
export function useTopology(): TopologyContextValue {
  const context = useContext(TopologyContext);
  if (!context) throw new Error('useTopology must be used within a TopologyProvider');
  return context;
}

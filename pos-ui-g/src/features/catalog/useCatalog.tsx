import { createContext, useContext, type ReactNode } from 'react';

import type { MenuFolder, MenuItem } from '../../types';

/** Effective catalog/menu read model used to compose new orders. */
export type CatalogContextValue = {
  menuItems: MenuItem[];
  catalogFolders: MenuFolder[];
};

const CatalogContext = createContext<CatalogContextValue | undefined>(undefined);

/** Provides effective catalog items independently from transactional order state. */
export function CatalogProvider({ value, children }: { value: CatalogContextValue; children: ReactNode }) {
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

/** Returns the effective catalog/menu read model. */
export function useCatalog(): CatalogContextValue {
  const context = useContext(CatalogContext);
  if (!context) throw new Error('useCatalog must be used within a CatalogProvider');
  return context;
}

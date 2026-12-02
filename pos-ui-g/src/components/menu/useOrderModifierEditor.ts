import { useState } from 'react';

import type { OrderContextValue } from '../../features/order/useOrder';
import type { MenuItem, SelectedModifier } from '../../types';

type EditorOptions = Pick<OrderContextValue, 'tableModeEnabled' | 'addMenuItemToOrder'> & { canExpandOrder: boolean };

/** Модальное добавление modifiers сохраняет прежнюю add-команду и close.
 * Существующая строка редактируется через ActionsDialog, не второй modal state.
 * Допуск и неизвестный outcome остаются у feature/backend owners, без retry. */
export function useOrderModifierEditor(options: EditorOptions) {
  const [selectedItemForMod, setSelectedItemForMod] = useState<MenuItem | null>(null);
  const [isModModalOpen, setModModalOpen] = useState(false);

  const handleModifiersSubmit = (selections: SelectedModifier[]) => {
    if (!options.tableModeEnabled || !selectedItemForMod || !options.canExpandOrder) return;
    options.addMenuItemToOrder(selectedItemForMod, selections);
    setModModalOpen(false);
    setSelectedItemForMod(null);
  };

  return { selectedItemForMod, setSelectedItemForMod, isModModalOpen: options.tableModeEnabled && isModModalOpen, setModModalOpen, handleModifiersSubmit };
}

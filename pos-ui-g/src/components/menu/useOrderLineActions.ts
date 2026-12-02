import { useState } from 'react';

import type { OrderContextValue } from '../../features/order/useOrder';
import type { MenuItem, OrderLine, SelectedModifier } from '../../types';

type ActionOptions = Pick<OrderContextValue, 'tableModeEnabled' | 'lineDetailsEditable' | 'updateCommentAndCourse' | 'editOrderLineModifiers' | 'removeOrderLine'> & { isGuestSettlement: boolean; menuItems: MenuItem[] };
type LineDetails = { comment: string; course: number; modifiers: SelectedModifier[] };

/** Обычный click и обязательная void reason имеют разные входы, но один dialog
 * intent. Команды/результаты остаются у прежнего order feature без retry. */
export function useOrderLineActions(options: ActionOptions) {
  const [clickedLineForActions, setClickedLineForActions] = useState<OrderLine | null>(null);
  const [isActionsModalOpen, setActionsModalOpen] = useState(false);
  const selectedActionMenuItem = clickedLineForActions ? options.menuItems.find(item => item.id === clickedLineForActions.itemId) : null;
  const openLineActions = (line: OrderLine) => {
    setClickedLineForActions(line);
    setActionsModalOpen(true);
  };
  const handleLineClick = (line: OrderLine) => {
    if (!options.tableModeEnabled || options.isGuestSettlement) return;
    openLineActions(line);
  };
  const onUpdateLine = (comment: string, course: number, modifiers: SelectedModifier[]) => updateLineDetails(clickedLineForActions, selectedActionMenuItem, options, { comment, course, modifiers });
  const onDeleteLine = async (reason?: string) => {
    if (clickedLineForActions) return options.removeOrderLine(clickedLineForActions.id, reason);
    return false;
  };
  return { clickedLineForActions, isActionsModalOpen, setActionsModalOpen, selectedActionMenuItem, openLineActions, handleLineClick, onUpdateLine, onDeleteLine };
}

function updateLineDetails(line: OrderLine | null, menuItem: MenuItem | null | undefined, options: ActionOptions, details: LineDetails): void {
  if (!line) return;
  if (options.lineDetailsEditable !== false) options.updateCommentAndCourse(line.id, details.comment, details.course);
  if (options.tableModeEnabled && menuItem?.modifierGroups?.length) options.editOrderLineModifiers(line.id, details.modifiers);
}

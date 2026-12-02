import type { MenuItem, OrderLine } from '../../types';

/** UI-предел принятой строки не меняется вслед за Menu. Только legacy absence
 * сохраняет прежнюю подсказку; окончательный допуск количества принадлежит backend. */
export function acceptedLineQuantityLimit(line: Pick<OrderLine, 'saleProperties'>, currentItem?: Pick<MenuItem, 'singleUnitPerLine'>): number | undefined {
  if (line.saleProperties) return line.saleProperties.singleUnitPerLine ? 1 : undefined;
  return currentItem?.singleUnitPerLine ? 1 : undefined;
}

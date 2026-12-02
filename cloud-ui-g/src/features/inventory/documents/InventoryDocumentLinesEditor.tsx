import { Plus, Trash2 } from 'lucide-react';

import { CatalogItem } from '../../catalog';
import { Currency, MeasurementUnit } from '../../reference';
import { useI18n } from '../../../shared/i18n/I18nProvider';
import Button, { IconButton } from '../../../shared/ui/Button';
import EmptyState from '../../../shared/ui/EmptyState';
import EntityLookup from '../../../shared/ui/EntityLookup';
import { fieldControlClass } from '../../../shared/ui/Field';
import UnitSelect from '../../../shared/ui/UnitSelect';
import { unitEquivalent, unitOptionsFor } from '../../../shared/units/unitConversion';
import { currencySettingsForCode, formatMoneyMinor } from '../../../shared/utils/format';
import {
  currencyMinorDigits,
  emptyDocumentLine,
  lineTotalMinor,
  majorToMinor,
  type InventoryDocumentLineDraft,
  type InventoryDocumentLineErrors,
  type ManualDocumentType,
} from './inventoryDocumentModel';

type Props = {
  type: ManualDocumentType;
  lines: InventoryDocumentLineDraft[];
  errors: InventoryDocumentLineErrors[];
  items: CatalogItem[];
  units: MeasurementUnit[];
  currencyCode: string;
  currencies: Currency[];
  onChange: (lines: InventoryDocumentLineDraft[]) => void;
};

export default function InventoryDocumentLinesEditor({
  type,
  lines,
  errors,
  items,
  units,
  currencyCode,
  currencies,
  onChange,
}: Props) {
  const { t } = useI18n();
  const isPurchase = type === 'PURCHASE';
  const currency = currencies.find((item) => item.alpha_code === currencyCode);
  const currencySettings = currencySettingsForCode(currencyCode, currencies);
  const digits = currencyMinorDigits(currencyCode, currencies);

  const updateLine = (index: number, patch: Partial<InventoryDocumentLineDraft>) => {
    onChange(lines.map((line, lineIndex) => lineIndex === index ? { ...line, ...patch } : line));
  };

  if (items.length === 0) {
    return (
      <EmptyState
        title={t('inventory.documents.form.noEligibleItems')}
        description={t('inventory.documents.form.noEligibleItemsHint')}
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded border border-pos-border">
        <table className={`w-full text-left text-sm ${isPurchase ? 'min-w-[940px]' : 'min-w-[720px]'}`}>
          <thead className="bg-pos-surface-raised text-xs text-pos-text-muted">
            <tr>
              <th className="w-10 px-3 py-2 font-semibold">{t('inventory.documents.lines.number')}</th>
              <th className="min-w-72 px-3 py-2 font-semibold">{t('inventory.documents.lines.item')}</th>
              <th className="w-40 px-3 py-2 font-semibold">{type === 'INVENTORY_COUNT' ? t('inventory.documents.form.countedQuantity') : t('inventory.quantity')}</th>
              <th className="w-32 px-3 py-2 font-semibold">{t('inventory.unit')}</th>
              {isPurchase ? <th className="w-44 px-3 py-2 font-semibold">{t('inventory.documents.form.unitCostMajor')}</th> : null}
              {isPurchase ? <th className="w-36 px-3 py-2 text-right font-semibold">{t('inventory.documents.form.lineTotal')}</th> : null}
              <th className="w-14 px-3 py-2 text-right font-semibold">{t('inventory.documents.form.rowActions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-pos-border">
            {lines.map((line, index) => {
              const rowErrors = errors[index] ?? {};
              const selectedItem = items.find((item) => item.id === line.catalogItemId) ?? null;
              const lineEquivalent = unitEquivalent(line.quantity, line.unitCode, units);
              const unitCostMinor = isPurchase ? majorToMinor(line.unitCostMajor, digits) : 0;
              const totalMinor = unitCostMinor === null ? null : lineTotalMinor(line.quantity, unitCostMinor);
              return (
                <tr key={line.key} className="align-top">
                  <td className="px-3 py-3 font-mono text-xs tabular-nums text-pos-text-muted">{index + 1}</td>
                  <td className="space-y-1.5 px-3 py-3">
                    <EntityLookup
                      id={`inventory-document-line-item-${line.key}`}
                      value={selectedItem}
                      items={items}
                      getKey={(item) => item.id}
                      getTextValue={(item) => item.name}
                      getSearchText={(item) => `${item.name} ${item.sku}`}
                      renderItem={(item) => (
                        <>
                          <span className="block truncate font-medium">{item.name}</span>
                          <span className="block truncate text-pos-text-muted">
                            {item.sku} · {t(`inventory.recipes.kinds.${item.kind}`)} · {item.stock_base_unit_code || item.base_unit}
                          </span>
                        </>
                      )}
                      onChange={(item) => updateLine(index, {
                        catalogItemId: item?.id ?? '',
                        unitCode: item ? item.stock_base_unit_code || item.base_unit : line.unitCode,
                      })}
                      clearable
                      clearLabel={t('entityLookup.clear')}
                      invalid={Boolean(rowErrors.item)}
                      placeholder={t('inventory.documents.form.itemSearchPlaceholder')}
                      inputLabel={t('inventory.documents.form.itemPickerAria').replace('{number}', String(index + 1))}
                      openLabel={t('entityLookup.open')}
                      featuredLabel={t('entityLookup.featured')}
                      resultsLabel={t('entityLookup.results')}
                      loadingLabel={t('entityLookup.loading')}
                      emptyLabel={t('entityLookup.empty')}
                    />
                    {selectedItem ? (
                      <p className="text-xs text-pos-text-muted">
                        {selectedItem.sku} · {t(`inventory.recipes.kinds.${selectedItem.kind}`)} · {selectedItem.stock_base_unit_code || selectedItem.base_unit}
                      </p>
                    ) : null}
                    {rowErrors.item ? <RowError>{t('inventory.documents.form.errors.itemRequired')}</RowError> : null}
                  </td>
                  <td className="px-3 py-3">
                    <input
                      aria-label={t('inventory.documents.form.quantityAria').replace('{number}', String(index + 1))}
                      inputMode="decimal"
                      value={line.quantity}
                      className={`${fieldControlClass(Boolean(rowErrors.quantity))} tabular-nums`}
                      onChange={(event) => updateLine(index, { quantity: event.target.value })}
                    />
                    {rowErrors.quantity ? (
                      <RowError>{t(type === 'INVENTORY_COUNT'
                        ? 'inventory.documents.form.errors.quantityNonNegative'
                        : 'inventory.documents.form.errors.quantityPositive')}</RowError>
                    ) : null}
                  </td>
                  <td className="px-3 py-3">
                    <UnitSelect
                      id={`inventory-document-line-unit-${line.key}`}
                      value={line.unitCode}
                      units={unitOptionsFor(units, selectedItem?.stock_base_unit_code || selectedItem?.base_unit || line.unitCode, line.unitCode)}
                      allowEmpty
                      hasError={Boolean(rowErrors.unit)}
                      onChange={(value) => updateLine(index, { unitCode: value })}
                    />
                    {rowErrors.unit ? <RowError>{t('inventory.documents.form.errors.unitRequired')}</RowError> : null}
                    {!rowErrors.unit && lineEquivalent ? (
                      <p className="mt-1 whitespace-nowrap text-xs tabular-nums text-pos-text-muted" aria-label={t('inventory.recipes.equivalentQuantity')}>
                        {lineEquivalent.multiple} = {lineEquivalent.canonical}
                      </p>
                    ) : null}
                  </td>
                  {isPurchase ? (
                    <td className="px-3 py-3">
                      <div className="flex h-7 items-center rounded border border-pos-border-strong bg-pos-surface px-3 focus-within:border-pos-accent focus-within:ring-2 focus-within:ring-pos-accent-soft">
                        {currency?.symbol ? <span className="mr-1 text-sm text-pos-text-muted">{currency.symbol}</span> : null}
                        <input
                          aria-label={t('inventory.documents.form.unitCostAria').replace('{number}', String(index + 1))}
                          inputMode="decimal"
                          value={line.unitCostMajor}
                          className="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-sm tabular-nums text-pos-text-primary outline-none"
                          onChange={(event) => updateLine(index, { unitCostMajor: event.target.value })}
                        />
                      </div>
                      {rowErrors.unitCost ? <RowError>{t('inventory.documents.form.errors.unitCostInvalid')}</RowError> : null}
                    </td>
                  ) : null}
                  {isPurchase ? (
                    <td className="px-3 py-3 text-right font-mono text-sm tabular-nums text-pos-text-primary">
                      {totalMinor === null ? t('inventory.documents.emptyValue') : formatMoneyMinor(totalMinor, currencySettings)}
                    </td>
                  ) : null}
                  <td className="px-3 py-3 text-right">
                    <IconButton
                      icon={Trash2}
                      label={t('inventory.documents.form.removeLineAria').replace('{number}', String(index + 1))}
                      variant="ghost"
                      disabled={lines.length === 1}
                      onClick={() => onChange(lines.filter((_, lineIndex) => lineIndex !== index))}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Button icon={Plus} size="sm" onClick={() => onChange([...lines, emptyDocumentLine()])}>
        {t('inventory.documents.form.addLine')}
      </Button>
    </div>
  );
}

function RowError({ children }: { children: string }) {
  return <p className="mt-1 text-xs text-pos-danger">{children}</p>;
}

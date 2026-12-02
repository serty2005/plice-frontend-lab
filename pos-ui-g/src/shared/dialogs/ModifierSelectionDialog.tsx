import React, { useState, useEffect } from 'react';
import { MenuItem, SelectedModifier, ModifierGroup } from '../../types';
import { useI18n } from '../i18n/I18nProvider';
import { PosButton, PosDialog, PosSelectableChip } from '../ui';
import { Check } from 'lucide-react';
import { formatMoneyMinor, type CurrencySettings } from '../money';
import {
  initialSelectionsForMode,
  modifierSelectionTotal,
  toggleModifierSelection,
} from './modifierSelection';

interface ModifierSelectionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  item: MenuItem | null;
  initialSelections?: SelectedModifier[];
  mode?: 'add' | 'edit';
  currencySettings: CurrencySettings;
  onSubmit: (selections: SelectedModifier[]) => void;
}

export const ModifierSelectionDialog: React.FC<ModifierSelectionDialogProps> = ({
  isOpen,
  onClose,
  item,
  initialSelections = [],
  mode = 'add',
  currencySettings,
  onSubmit
}) => {
  const { t } = useI18n();
  const [selections, setSelections] = useState<SelectedModifier[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const dialogMode = mode === 'edit' ? 'edit' : 'add';
  const effectiveInitialSelections = dialogMode === 'edit' ? initialSelections : undefined;

  const itemId = item?.id;
  // Draft создаётся при открытии/смене позиции, а не при фоновом обновлении reference.
  useEffect(() => {
    if (item) {
      setSelections(initialSelectionsForMode(item, dialogMode, effectiveInitialSelections));
      setErrors({});
    }
  }, [dialogMode, itemId, isOpen]);

  if (!item || !item.modifierGroups) return null;

  const handleOptionToggle = (group: ModifierGroup, optionId: string, optionName: string, optionPrice: number) => {
    setSelections(prev => toggleModifierSelection(prev, group, {
      id: optionId,
      name: optionName,
      price: optionPrice,
    }));

    // Clear group errors
    if (errors[group.id]) {
      setErrors(prev => {
        const next = { ...prev };
        delete next[group.id];
        return next;
      });
    }
  };

  const handleValidationAndSubmit = () => {
    const nextErrors: Record<string, string> = {};
    let valid = true;

    item.modifierGroups?.forEach(group => {
      const groupSelections = selections.filter(sel => sel.groupId === group.id);
      if (groupSelections.length < group.minRequired) {
        nextErrors[group.id] = `${t('modals.modifierMinRequired')}: ${group.minRequired}`;
        valid = false;
      }
    });

    if (!valid) {
      setErrors(nextErrors);
      return;
    }

    onSubmit(selections);
  };

  const calculatedTotal = modifierSelectionTotal(item.price, selections);

  return (
    <PosDialog
      isOpen={isOpen}
      dirty={JSON.stringify(selections) !== JSON.stringify(initialSelectionsForMode(item, dialogMode, effectiveInitialSelections))}
      onClose={onClose}
      title={mode === 'edit' ? t('modals.modifierEditTitle') : t('modals.modifierSetupTitle')}
      footer={
        <>
          <PosButton variant="secondary" size="sm" onClick={onClose}>
            {t('common.cancel')}
          </PosButton>
          <PosButton 
            id="modifier-submit-btn"
            variant="primary" 
            size="sm" 
            onClick={handleValidationAndSubmit}
            icon={<Check className="w-4 h-4" />}
          >
            {mode === 'edit' ? t('common.save') : t('common.confirm')} ({formatMoneyMinor(calculatedTotal, currencySettings)})
          </PosButton>
        </>
      }
    >
      <div className="flex flex-col gap-6 select-none">
        
        {/* Core Item Header */}
        <div className="border-b border-[var(--pos-border)] pb-4">
          <h4 className="font-sans text-base font-bold text-[var(--pos-text-primary)]">{item.name}</h4>
          <span className="font-sans text-xs font-semibold text-[var(--pos-text-muted)]">{t('modals.modifierBasePrice')}: {formatMoneyMinor(item.price, currencySettings)}</span>
        </div>

        {/* Modifier groups iterator */}
        {item.modifierGroups.map((group) => {
          const groupSelections = selections.filter(sel => sel.groupId === group.id);
          const hasError = errors[group.id];

          return (
            <div key={group.id} id={`mod-group-${group.id}`} className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-sans text-xs font-bold tracking-normal text-[var(--pos-text-secondary)]">
                  {group.name}
                  {group.minRequired > 0 && <span className="text-[var(--pos-status-danger)] ml-0.5">*</span>}
                </span>
                <span className="font-sans text-xs text-[var(--pos-text-muted)]">
                  ({t('modals.modifierMin')}: {group.minRequired} / {t('modals.modifierMax')}: {group.maxAllowed})
                </span>
              </div>

              {/* Selector buttons list */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {group.options.map((opt) => {
                  const isSelected = selections.some(sel => sel.optionId === opt.id);
                  
                  return (
                    <PosSelectableChip
                      key={opt.id}
                      id={`mod-opt-${opt.id}`}
                      active={isSelected}
                      onClick={() => handleOptionToggle(group, opt.id, opt.name, opt.price)}
                      className="h-[48px] px-4 font-sans text-xs font-semibold flex items-center justify-between normal-case tracking-normal"
                    >
                      <span className="min-w-0 break-words">{opt.name}</span>
                      <span className="font-sans font-bold shrink-0 ml-2">
                        {opt.price > 0 ? `+${formatMoneyMinor(opt.price, currencySettings)}` : formatMoneyMinor(opt.price, currencySettings)}
                      </span>
                    </PosSelectableChip>
                  );
                })}
              </div>

              {hasError && (
                <span className="font-sans text-xs font-semibold text-[var(--pos-status-danger)] block select-none">
                  {hasError}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </PosDialog>
  );
};

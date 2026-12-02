import { useEffect, useState } from 'react';
import { ArrowRightLeft, ClipboardList, PackageOpen, Trash2, type LucideIcon } from 'lucide-react';

import { useI18n } from '../../../shared/i18n/I18nProvider';
import Button from '../../../shared/ui/Button';
import Modal from '../../../shared/ui/Modal';
import InventoryDocumentForm from './InventoryDocumentForm';
import { MANUAL_DOCUMENT_TYPES, type ManualDocumentType } from './inventoryDocumentModel';

const typeIcons: Record<ManualDocumentType, LucideIcon> = {
  PURCHASE: PackageOpen,
  WASTE: Trash2,
  INVENTORY_COUNT: ClipboardList,
  TRANSFER: ArrowRightLeft,
};

export default function CreateInventoryDocumentModal({
  open,
  restaurantId,
  onClose,
  onSuccess,
}: {
  open: boolean;
  restaurantId: string;
  onClose: () => void;
  onSuccess: (documentId: string) => void | Promise<void>;
}) {
  const { t } = useI18n();
  const [selectedType, setSelectedType] = useState<ManualDocumentType | null>(null);

  useEffect(() => {
    if (!open) setSelectedType(null);
  }, [open, restaurantId]);

  if (selectedType) {
    return (
      <InventoryDocumentForm
        open={open}
        mode="create"
        restaurantId={restaurantId}
        type={selectedType}
        onBack={() => setSelectedType(null)}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    );
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('inventory.documents.form.createTitle')}
      closeLabel={t('inventory.documents.form.closeAria')}
      width="lg"
      footer={<Button onClick={onClose}>{t('inventory.documents.form.cancel')}</Button>}
    >
      <p className="text-sm text-pos-text-secondary">{t('inventory.documents.form.chooseTypeHint')}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {MANUAL_DOCUMENT_TYPES.map((type) => {
          const Icon = typeIcons[type];
          return (
            <button
              key={type}
              type="button"
              className="group flex min-h-28 items-start gap-3 rounded border border-pos-border-strong bg-pos-surface p-4 text-left outline-none transition-colors hover:border-pos-accent hover:bg-pos-accent-soft focus-visible:border-pos-accent focus-visible:ring-2 focus-visible:ring-pos-accent-soft"
              onClick={() => setSelectedType(type)}
            >
              <span className="flex h-7 w-9 shrink-0 items-center justify-center rounded bg-pos-surface-raised text-pos-accent group-hover:bg-pos-surface">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-pos-text-primary">{t(`inventory.documentTypes.${type}`)}</span>
                <span className="mt-1 block text-xs leading-relaxed text-pos-text-secondary">
                  {t(`inventory.documents.form.typeDescriptions.${type}`)}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}

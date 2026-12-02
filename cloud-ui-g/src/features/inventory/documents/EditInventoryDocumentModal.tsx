import { InventoryDocumentDetail } from '..';
import InventoryDocumentForm from './InventoryDocumentForm';
import { isManualDocumentType } from './inventoryDocumentModel';

export default function EditInventoryDocumentModal({
  open,
  restaurantId,
  detail,
  onClose,
  onSuccess,
  onReloadConflict,
}: {
  open: boolean;
  restaurantId: string;
  detail: InventoryDocumentDetail | null;
  onClose: () => void;
  onSuccess: (documentId: string) => void | Promise<void>;
  onReloadConflict: () => void | Promise<void>;
}) {
  if (!detail || !isManualDocumentType(detail.header.type)) return null;
  return (
    <InventoryDocumentForm
      open={open}
      mode="edit"
      restaurantId={restaurantId}
      type={detail.header.type}
      detail={detail}
      onClose={onClose}
      onSuccess={onSuccess}
      onReloadConflict={onReloadConflict}
    />
  );
}

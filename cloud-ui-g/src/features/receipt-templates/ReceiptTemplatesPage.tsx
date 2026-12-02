import { useI18n } from '../../shared/i18n/I18nProvider';
import ReceiptTemplatesPanel from './ReceiptTemplatesPanel';

// Шаблоны печати имеют server scope: они не зависят от выбранного ресторана.
export default function ReceiptTemplatesPage({ entitlements }: { entitlements: Record<string, boolean> }) {
  const { t } = useI18n();
  return <section className="space-y-4"><h2 className="sr-only">{t('receiptTemplates.pageTitle')}</h2><ReceiptTemplatesPanel entitlements={entitlements} /></section>;
}

import { useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { refreshEntitlements, useCapabilities } from '../auth';
import { ApiError } from '../../shared/api/errors';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { productModules } from '../../shared/licenseModules';
import EmptyState from '../../shared/ui/EmptyState';
import Button from '../../shared/ui/Button';
import Badge from '../../shared/ui/Badge';
import DataTable from '../../shared/ui/DataTable';
import LoadingSkeleton from '../../shared/ui/LoadingSkeleton';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';

export default function LicensesPage() {
  const { t } = useI18n();
  const { status, allowed, refresh } = useCapabilities();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const cooldownTimer = useRef<ReturnType<typeof globalThis.setInterval> | null>(null);
  const mounted = useRef(true);

  const startCooldown = (seconds: number) => {
    if (cooldownTimer.current) globalThis.clearInterval(cooldownTimer.current);
    setCooldownSeconds(seconds);
    cooldownTimer.current = globalThis.setInterval(() => {
      setCooldownSeconds((current) => {
        if (current <= 1) {
          if (cooldownTimer.current) globalThis.clearInterval(cooldownTimer.current);
          return 0;
        }
        return current - 1;
      });
    }, 1000);
  };

  // Shell перемонтирует страницу при смене identity/ресторана; поздний POST старой области игнорируется.
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (cooldownTimer.current) globalThis.clearInterval(cooldownTimer.current);
    };
  }, []);

  const reload = async () => {
    setRefreshing(true);
    setError(null);
    try {
      await refreshEntitlements();
      if (!mounted.current) return;
      refresh();
    } catch (nextError) {
      if (!mounted.current) return;
      setError(nextError);
      if (nextError instanceof ApiError && nextError.status === 429 && nextError.retryAfterSeconds > 0) {
        startCooldown(nextError.retryAfterSeconds);
      }
    } finally {
      if (mounted.current) setRefreshing(false);
    }
  };

  const modules = status === 'ready' ? productModules.filter(module => allowed.includes(module.id)) : [];

  return <div className="min-w-0 space-y-4">
    <header className="ui-toolbar justify-between">
      <h2 className="sr-only">{t('licenses.pageTitle')}</h2>
      <Button icon={RefreshCw} onClick={() => { void reload(); }} disabled={refreshing || status === 'loading' || cooldownSeconds > 0}>
        {refreshing || status === 'loading' ? t('edge.refreshing') : cooldownSeconds > 0 ? `${t('licenses.refreshCooldown')} (${cooldownSeconds}s)` : error ? t('ui.retry') : t('ux.refresh')}
      </Button>
    </header>
    {error ? <SafeErrorBanner error={error} /> : null}
    {status === 'loading' ? <LoadingSkeleton cards={3} /> : null}
    {status === 'blocked' ? <EmptyState title={t('licenses.unavailableTitle')} description={t('licenses.retryDescription')} /> : null}
    {status === 'ready' && modules.length === 0 ? <EmptyState title={t('licenses.noModulesTitle')} description={t('licenses.retryDescription')} /> : null}
    {modules.length > 0 ? <>
      <dl className="ui-metrics">
        <div><dt>{t('licenses.fields.modules')}</dt><dd className="tabular-nums">{modules.length}</dd></div>
      </dl>
      <section className="ui-section p-0">
        <DataTable columns={[
          { key: 'module', header: t('ringOperations.licenses.module'), render: module => t(module.labelKey) },
          { key: 'state', header: t('licenses.fields.status'), render: () => <Badge tone="success">{t('licenses.enabled')}</Badge> },
        ]} rows={modules} rowKey={module => module.id} emptyLabel={t('licenses.noModulesTitle')} />
      </section>
    </> : null}
  </div>;
}

import { useEffect, useRef, useState } from 'react';
import { listRestaurantPaymentMethods, setRestaurantPaymentMethodEnabled, type RestaurantPaymentMethod } from '../payment';
import { getRestaurantDeliverySettings, putRestaurantDeliverySettings, type RestaurantDeliverySettings } from '../pricing';
import { useDraftGuard } from '../../shared/navigation/DraftGuard';
import { useI18n } from '../../shared/i18n/I18nProvider';
import Button from '../../shared/ui/Button';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import LoadingSkeleton from '../../shared/ui/LoadingSkeleton';
import StatusBadge from '../../shared/ui/StatusBadge';

// Изменения enablement и guest settlement — независимые endpoints: успех каждого
// сохраняется отдельно, а ошибочный scope остаётся черновиком без повторения успехов.
export default function RestaurantPaymentSettings({ restaurantId, canGuests }: { restaurantId: string; canGuests: boolean }) {
  const { t } = useI18n();
  const mutation = useRef(false);
  const activeRestaurant = useRef(restaurantId); activeRestaurant.current = restaurantId;
  // Новый объект при revoke/regrant не даёт старому save продолжить guest PUT.
  const guestContext = useRef({ restaurantId, canGuests });
  if (guestContext.current.restaurantId !== restaurantId || guestContext.current.canGuests !== canGuests) guestContext.current = { restaurantId, canGuests };
  useEffect(() => () => { guestContext.current = { ...guestContext.current }; }, []);
  const [methods, setMethods] = useState<RestaurantPaymentMethod[]>([]);
  const [draft, setDraft] = useState<Record<string, boolean>>({});
  const [settings, setSettings] = useState<RestaurantDeliverySettings | null>(null);
  const [split, setSplit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, unknown>>({});
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const changed = methods.filter(method => draft[method.id] !== method.restaurant_enabled);
  const dirty = changed.length > 0 || Boolean(canGuests && settings && split !== settings.split_discounts_proportionally);
  function reset() { setDraft(Object.fromEntries(methods.map(item => [item.id, item.restaurant_enabled]))); setSplit(settings?.split_discounts_proportionally ?? false); setErrors({}); }
  useDraftGuard(dirty, reset);
  useEffect(() => {
    let current = true;
    activeRestaurant.current = restaurantId;
    setLoading(true); setErrors({});
    void listRestaurantPaymentMethods(restaurantId).then(nextMethods => {
      if (!current) return;
      setMethods(nextMethods); setDraft(Object.fromEntries(nextMethods.map(item => [item.id, item.restaurant_enabled])));
    }).catch(error => { if (current) setErrors({ load: error }); }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; activeRestaurant.current = ''; };
  }, [restaurantId]);
  useEffect(() => {
    let current = true;
    setSettings(null); setSplit(false);
    setErrors(previous => { const next = { ...previous }; delete next.guestLoad; delete next.settlement; return next; });
    setSettingsLoading(canGuests);
    if (canGuests) void getRestaurantDeliverySettings(restaurantId).then(value => {
      if (current) { setSettings(value); setSplit(value.split_discounts_proportionally); }
    }).catch(error => { if (current) setErrors(previous => ({ ...previous, guestLoad: error })); })
      .finally(() => { if (current) setSettingsLoading(false); });
    return () => { current = false; };
  }, [restaurantId, canGuests]);
  async function save() {
    if (saving || loading || mutation.current || !dirty) return;
    const context = guestContext.current;
    mutation.current = true; setSaving(true); setErrors({}); setSavedIds([]);
    for (const method of changed) {
      try {
        const persisted = await setRestaurantPaymentMethodEnabled(restaurantId, method.id, draft[method.id]);
        if (activeRestaurant.current !== restaurantId) break;
        setMethods(current => current.map(item => item.id === method.id ? persisted : item));
        setSavedIds(current => [...current, method.id]);
      } catch (error) { setErrors(current => ({ ...current, [method.id]: error })); }
    }
    if (guestContext.current === context && canGuests && settings && split !== settings.split_discounts_proportionally) {
      try {
        const persisted = await putRestaurantDeliverySettings(restaurantId, settings.delivery_fee_enabled, settings.delivery_fee_policy_id, split, settings.revision);
        if (guestContext.current === context) { setSettings(persisted); setSavedIds(current => [...current, 'settlement']); }
      } catch (error) { if (guestContext.current === context) setErrors(current => ({ ...current, settlement: error })); }
    }
    mutation.current = false; setSaving(false);
  }
  return <div className="space-y-8">
    {loading ? <LoadingSkeleton cards={2} /> : null}
    <section className="ring-section"><h3>{t('paymentMethods.directoryTitle')}</h3>
      {errors.load ? <SafeErrorBanner error={errors.load} /> : null}
      <div className="overflow-x-auto"><table className="ring-table"><thead><tr><th>{t('paymentMethods.columns.name')}</th><th>{t('paymentMethods.columns.kind')}</th><th>{t('paymentMethods.columns.cashDrawer')}</th><th>{t('paymentMethods.columns.restaurantEnabled')}</th></tr></thead><tbody>
        {(['cash', 'card', 'other'] as const).map(kind => <tr key={kind}><td>{t(`paymentMethods.kinds.${kind}`)}</td><td>{t(`paymentMethods.kinds.${kind}`)}</td><td>{kind === 'cash' ? t('paymentMethods.labels.yes') : '—'}</td><td><span className="text-pos-text-secondary">{t('restaurantWorkspace.alwaysEnabled')}</span></td></tr>)}
        {methods.map(method => <tr key={method.id}><td><span>{method.name}</span><small className="block font-mono text-pos-text-muted">{method.code}</small>{errors[method.id] ? <SafeErrorBanner error={errors[method.id]} /> : null}{savedIds.includes(method.id) ? <StatusBadge tone="success">{t('restaurantWorkspace.savedScope')}</StatusBadge> : null}</td><td>{t(`paymentMethods.kinds.${method.kind}`)}</td><td>{method.affects_cash_drawer ? t('paymentMethods.labels.yes') : '—'}</td><td><input aria-label={method.name} type="checkbox" checked={Boolean(draft[method.id])} disabled={loading || saving || method.status === 'archived'} onChange={event => setDraft(current => ({ ...current, [method.id]: event.target.checked }))} /></td></tr>)}
      </tbody></table></div>
    </section>
    {canGuests ? <section className="ring-section" aria-label={t('pricing.guestSettlement.title')}><h3>{t('pricing.guestSettlement.title')}</h3>{settingsLoading ? <LoadingSkeleton cards={1} /> : null}{errors.guestLoad ? <SafeErrorBanner error={errors.guestLoad} /> : null}<label className="flex items-center gap-2"><input type="checkbox" checked={split} disabled={loading || settingsLoading || saving || !settings} onChange={event => setSplit(event.target.checked)} />{t('pricing.guestSettlement.splitDiscounts')}</label><p className="mt-2 text-xs text-pos-text-secondary">{t(split ? 'pricing.guestSettlement.modeProportional' : 'pricing.guestSettlement.modeSourceKeeps')}</p><ul className="mt-2 space-y-1 text-xs text-pos-text-secondary"><li>{t('pricing.guestSettlement.exampleProportional')}</li><li>{t('pricing.guestSettlement.exampleSourceKeeps')}</li></ul>{errors.settlement ? <SafeErrorBanner error={errors.settlement} /> : null}</section> : null}
    {dirty ? <div className="ring-savebar"><span className="mr-auto text-xs text-pos-text-secondary">{t('restaurantWorkspace.unsaved')}</span><Button disabled={saving} onClick={reset}>{t('restaurants.form.cancel')}</Button><Button variant="primary" disabled={saving || loading} onClick={() => void save()}>{t('restaurants.form.save')}</Button></div> : null}
  </div>;
}

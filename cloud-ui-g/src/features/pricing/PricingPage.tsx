import { useEffect, useRef, useState } from 'react';
import { createPricingPolicy, createTaxProfile, createTaxRule, listPricingPolicies, listTaxProfiles, listTaxRules, updatePricingPolicy, updateTaxProfile, updateTaxRule, type PricingPolicy, type TaxProfile, type TaxRule } from './';
import { useWorkspaceTab } from '../../shared/navigation/WorkspaceTabs';
import { useDraftGuard } from '../../shared/navigation/DraftGuard';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useUserProfile } from '../../shared/profile/UserProfileProvider';
import Button from '../../shared/ui/Button';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import Tabs from '../../shared/ui/Tabs';
import Toast, { useToast } from '../../shared/ui/Toast';
import type { CurrencyFormatProfile, CurrencySettings } from '../../shared/utils/format';
import PricingPoliciesPanel from './PricingPoliciesPanel';
import TaxPackagePanel from './TaxPackagePanel';
import { buildCreatePricingPolicyPayload, buildUpdatePricingPolicyPayload, type PricingPolicyReorderUpdate } from './pricingForms';

type Props = { restaurantId: string; restaurantName?: string; fallbackRestaurant?: boolean; currencySettings?: CurrencySettings; restaurantCurrency?: string; restaurants?: Array<{ currency: string; status: string }>; currencies?: CurrencyFormatProfile[] };

type ReorderStep = { id: string; original: number; target: number };
type ReorderIntention = { first: ReorderStep; second: ReorderStep; conflict: boolean };

// Пара индексов — precondition для явного завершения; чужой новый порядок не перезаписывается.
function reorderState(intention: ReorderIntention, policies: PricingPolicy[]) {
  const first = policies.find(policy => policy.id === intention.first.id)?.application_index;
  const second = policies.find(policy => policy.id === intention.second.id)?.application_index;
  if (first === intention.first.target && second === intention.second.target) return 'complete';
  if (first === intention.first.original && second === intention.second.original) return 'original';
  if (first === intention.first.target && second === intention.second.original) return 'partial';
  return 'conflict';
}

/** Сетевая область редактирует определения; назначения и настройки находятся в ресторане. */
export default function PricingPage({ currencies = [], restaurants = [] }: Props) {
  const { t } = useI18n(); const { identity } = useUserProfile(); const canManage = Boolean(identity?.organization_manage);
  const [reorderIntention, setReorderIntention] = useState<ReorderIntention | null>(null);
  useDraftGuard(Boolean(reorderIntention), () => setReorderIntention(null));
  const { toastMessage, showToast } = useToast(); const [tab, setTab] = useWorkspaceTab('policies', ['policies', 'taxes']);
  const [policies, setPolicies] = useState<PricingPolicy[]>([]); const [profiles, setProfiles] = useState<TaxProfile[]>([]); const [rules, setRules] = useState<TaxRule[]>([]);
  const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false); const [error, setError] = useState<unknown>(null); const generation = useRef(0); const pending = useRef(false);
  const reload = async () => { const own = ++generation.current; setLoading(true); try { const [nextPolicies, nextProfiles, nextRules] = await Promise.all([listPricingPolicies(''), listTaxProfiles(), listTaxRules()]); if (own === generation.current) { setPolicies(nextPolicies); setProfiles(nextProfiles); setRules(nextRules); return nextPolicies; } } finally { if (own === generation.current) setLoading(false); } };
  useEffect(() => { void reload().catch(setError); return () => { generation.current++; }; }, []);
  const mutate = async (action: () => Promise<unknown>, message: string) => {
    if (pending.current) return false; pending.current = true; setSaving(true); setError(null);
    try {
      try { await action(); }
      catch (cause) { setError(cause); return false; }
      // Подтверждённый create закрывает форму даже при failed refresh, чтобы повтор не создавал дубль.
      try { await reload(); } catch (cause) { setError(cause); return true; }
      showToast(message); return true;
    }
    finally { pending.current = false; setSaving(false); }
  };
  function reconcile(intention: ReorderIntention, current: PricingPolicy[]) {
    const state = reorderState(intention, current);
    setReorderIntention(state === 'complete' || state === 'original' ? null : { ...intention, conflict: state === 'conflict' });
    return state;
  }
  const reorder = async (updates: PricingPolicyReorderUpdate[]) => {
    if (!canManage || pending.current || reorderIntention || updates.length !== 2) return false;
    const first = policies.find(policy => policy.id === updates[0].id);
    const second = policies.find(policy => policy.id === updates[1].id);
    if (!first || !second || first.id === second.id || first.application_index === second.application_index) return false;
    const intention: ReorderIntention = {
      first: { id: first.id, original: first.application_index, target: updates[0].applicationIndex },
      second: { id: second.id, original: second.application_index, target: updates[1].applicationIndex }, conflict: false,
    };
    pending.current = true; setSaving(true); setError(null); setReorderIntention(intention);
    try {
      await updatePricingPolicy(intention.first.id, { application_index: intention.first.target });
      await updatePricingPolicy(intention.second.id, { application_index: intention.second.target });
      setReorderIntention(null);
      setPolicies(current => current.map(policy => policy.id === first.id ? { ...policy, application_index: intention.first.target } : policy.id === second.id ? { ...policy, application_index: intention.second.target } : policy));
      try { await reload(); } catch (cause) { setError(cause); return true; }
      showToast(t('pricing.toast.reordered')); return true;
    } catch (cause) {
      setError(cause);
      try { const current = await reload(); if (current) reconcile(intention, current); } catch { /* Незаконченная операция сохраняется до явного reread. */ }
      return false;
    } finally { pending.current = false; setSaving(false); }
  };
  async function recoverReorder(finish: boolean) {
    const intention = reorderIntention;
    if (!canManage || !intention || pending.current) return;
    pending.current = true; setSaving(true); setError(null);
    try {
      // Каждый explicit recovery сначала читает authoritative пару, без auto-retry PATCH.
      const current = await listPricingPolicies(''); setPolicies(current);
      if (reconcile(intention, current) !== 'partial' || !finish) return;
      await updatePricingPolicy(intention.second.id, { application_index: intention.second.target });
      const verified = await listPricingPolicies(''); setPolicies(verified);
      if (reconcile(intention, verified) === 'complete') showToast(t('pricing.toast.reordered'));
    } catch (cause) { setError(cause); }
    finally { pending.current = false; setSaving(false); }
  }
  return <section className="space-y-4">
    <p className="text-sm text-pos-text-secondary">{t('ux.networkPricingScope')}</p>
    <Tabs tabs={[{ id: 'policies', label: t('pricing.tabs.policies') }, { id: 'taxes', label: t('pricing.tabs.taxes') }]} activeId={tab} onChange={(value) => setTab(value as 'policies' | 'taxes')} />
    {reorderIntention ? <div role="alert" className="ui-banner space-y-2"><p>{t(reorderIntention.conflict ? 'pricingNetwork.reorderConflict' : 'pricingNetwork.reorderPending')}</p><div className="flex flex-wrap gap-2">{canManage ? <><Button disabled={saving} onClick={() => void recoverReorder(false)}>{t('pricingNetwork.rereadOrder')}</Button><Button variant="primary" disabled={saving || reorderIntention.conflict} onClick={() => void recoverReorder(true)}>{t('pricingNetwork.finishReorder')}</Button></> : null}</div></div> : null}
    {loading ? <p role="status" className="text-pos-text-muted">{t('common.loading')}</p> : null}
    {error ? <SafeErrorBanner error={error} /> : null}{error && !policies.length && !profiles.length ? <Button onClick={() => { setError(null); void reload().catch(setError); }}>{t('ui.retry')}</Button> : null}
    {tab === 'policies' ? <PricingPoliciesPanel restaurantId="" restaurantName="" fallbackRestaurant={false} policies={policies} assignments={[]} loading={saving || Boolean(reorderIntention)} error={error}
      onCreate={(values) => mutate(() => createPricingPolicy(buildCreatePricingPolicyPayload(values)), t('pricing.toast.policyCreated'))}
      onUpdate={(id, values) => mutate(() => updatePricingPolicy(id, buildUpdatePricingPolicyPayload(values)), t('pricing.toast.policyUpdated'))}
      onSetStatus={(id, status) => mutate(() => updatePricingPolicy(id, { status }), t('pricing.toast.policyUpdated'))} onReorder={reorder} onSetAssignment={() => Promise.resolve(false)} /> : null}
    {tab === 'taxes' ? <TaxPackagePanel profiles={profiles} rules={rules} currencyProfiles={currencies} availableCurrencies={[...new Set(restaurants.filter((restaurant) => restaurant.status !== 'archived').map((restaurant) => restaurant.currency))]} loading={saving} error={error}
      onSaveProfile={(id, payload) => mutate(() => id ? updateTaxProfile(id, payload) : createTaxProfile(payload), t('pricing.toast.taxProfileCreated'))}
      onSaveRule={(id, payload) => mutate(() => id ? updateTaxRule(id, payload) : createTaxRule(payload), t('pricing.toast.taxRuleCreated'))} /> : null}
    <Toast message={toastMessage} />
  </section>;
}

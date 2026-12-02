import { useEffect, useRef, useState } from 'react';
import { assignPricingPolicy, assignTaxProfile, listPricingAssignments, listPricingPolicies, listTaxProfiles, listTaxProfileAssignments, listTaxRules, updatePricingAssignment, updateTaxProfileAssignment, type PricingAssignment, type PricingPolicy, type TaxProfileAssignment, type TaxProfile, type TaxRule } from '../pricing';
import type { Currency } from '../reference';
import { currencySettingsForCode, formatMoneyMinor } from '../../shared/utils/format';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useDraftGuard } from '../../shared/navigation/DraftGuard';
import Button from '../../shared/ui/Button';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import LoadingSkeleton from '../../shared/ui/LoadingSkeleton';

export default function RestaurantPricingSettings({ restaurantId, currency, currencies }: { restaurantId: string; currency: string; currencies: Currency[] }) {
  const { t } = useI18n();
  const mutation = useRef(false);
  const activeRestaurant = useRef(restaurantId); activeRestaurant.current = restaurantId;
  const [policies, setPolicies] = useState<PricingPolicy[]>([]);
  const [profiles, setProfiles] = useState<TaxProfile[]>([]);
  const [rules, setRules] = useState<TaxRule[]>([]);
  const [assignments, setAssignments] = useState<PricingAssignment[]>([]);
  const [taxAssignments, setTaxAssignments] = useState<TaxProfileAssignment[]>([]);
  const [draft, setDraft] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, unknown>>({});
  const baseline = Object.fromEntries([...policies.map(item => [item.id, assignments.some(value => value.pricing_policy_id === item.id && value.enabled)]), ...profiles.map(item => [item.id, taxAssignments.some(value => value.tax_profile_id === item.id && value.enabled)])]);
  const changed = Object.keys(draft).filter(id => draft[id] !== baseline[id]);
  const reset = () => { setDraft(baseline); setErrors({}); };
  useDraftGuard(changed.length > 0, reset);
  useEffect(() => {
    let current = true;
    setLoading(true); setErrors({});
    // Назначаем из tenant-справочника: effective набор ресторана исключает новые
    // и выключенные назначения, поэтому по нему нельзя построить редактор.
    void Promise.all([listPricingPolicies(''), listTaxProfiles(), listTaxRules(), listPricingAssignments(restaurantId), listTaxProfileAssignments(restaurantId)]).then(([p, tp, tr, pa, ta]) => {
      if (!current) return;
      const activePolicies = p.filter(item => item.status === 'published'); const activeProfiles = tp.filter(item => item.status === 'published');
      setPolicies(activePolicies); setProfiles(activeProfiles); setRules(tr); setAssignments(pa); setTaxAssignments(ta);
      setDraft(Object.fromEntries([...activePolicies.map(item => [item.id, pa.some(value => value.pricing_policy_id === item.id && value.enabled)]), ...activeProfiles.map(item => [item.id, ta.some(value => value.tax_profile_id === item.id && value.enabled)])]));
    }).catch(error => { if (current) setErrors({ load: error }); }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [restaurantId]);
  async function save() {
    if (saving || loading || mutation.current || !changed.length) return;
    mutation.current = true; setSaving(true); setErrors({});
    // Назначения не составляют одну транзакцию: подтвержденный ответ меняет baseline
    // только своей строки; при частичной ошибке остальные drafts остаются видимыми.
    for (const id of changed) {
      try {
        if (policies.some(item => item.id === id)) {
          const assignment = assignments.find(item => item.pricing_policy_id === id);
          const saved = assignment ? await updatePricingAssignment(assignment.id, { enabled: draft[id] }) : await assignPricingPolicy({ restaurant_id: restaurantId, pricing_policy_id: id, enabled: draft[id] });
          if (activeRestaurant.current !== restaurantId) break;
          setAssignments(current => [...current.filter(item => item.id !== saved.id), saved]);
        } else {
          const assignment = taxAssignments.find(item => item.tax_profile_id === id);
          const saved = assignment ? await updateTaxProfileAssignment(assignment.id, { enabled: draft[id] }) : await assignTaxProfile({ restaurant_id: restaurantId, tax_profile_id: id, enabled: draft[id] });
          if (activeRestaurant.current !== restaurantId) break;
          setTaxAssignments(current => [...current.filter(item => item.id !== saved.id), saved]);
        }
      } catch (error) { if (activeRestaurant.current === restaurantId) setErrors(current => ({ ...current, [id]: error })); }
    }
    mutation.current = false; setSaving(false);
  }
  const input = (id: string, name: string, disabled = false) => <><input type="checkbox" aria-label={name} checked={Boolean(draft[id])} disabled={saving || loading || disabled} onChange={event => setDraft(current => ({ ...current, [id]: event.target.checked }))} />{errors[id] ? <SafeErrorBanner error={errors[id]} /> : null}</>;
  const money = currencySettingsForCode(currency, currencies);
  return <div className="space-y-8">
    {loading ? <LoadingSkeleton cards={2} /> : null}{errors.load ? <SafeErrorBanner error={errors.load} /> : null}
    <section className="ring-section"><h3>{t('pricing.policies.title')}</h3><div className="overflow-x-auto"><table className="ring-table"><thead><tr><th>{t('pricing.policies.fields.name')}</th><th>{t('pricing.policies.fields.kind')}</th><th>{t('restaurantWorkspace.value')}</th><th>{t('restaurantWorkspace.enabled')}</th></tr></thead><tbody>{policies.map(policy => <tr key={policy.id}><td>{policy.name}</td><td>{t(`pricing.policies.kinds.${policy.kind}`)}</td><td className="tabular-nums">{policy.amount_kind === 'percentage' ? `${policy.value_basis_points / 100}%` : formatMoneyMinor(policy.amount_minor, money)}</td><td>{input(policy.id, policy.name)}</td></tr>)}</tbody></table></div></section>
    <section className="ring-section"><h3>{t('pricing.taxPackage.profilesTitle')}</h3><div className="overflow-x-auto"><table className="ring-table"><thead><tr><th>{t('restaurantWorkspace.profile')}</th><th>{t('restaurantWorkspace.value')}</th><th>{t('restaurants.form.currency')}</th><th>{t('restaurantWorkspace.enabled')}</th></tr></thead><tbody>{profiles.map(profile => {
      const incompatible = Boolean(profile.currency_code && profile.currency_code !== currency);
      return <tr key={profile.id}><td>{profile.name}</td><td>{rules.filter(item => item.tax_profile_id === profile.id && item.status === 'published').map(item => item.name).join(', ') || '—'}</td><td>{profile.currency_code || '—'}</td><td>{incompatible ? <span className="text-pos-warning">{t('restaurantWorkspace.otherCurrency')}</span> : input(profile.id, profile.name)}</td></tr>;
    })}</tbody></table></div></section>
    {changed.length ? <div className="ring-savebar"><span className="mr-auto text-xs text-pos-text-secondary">{t('restaurantWorkspace.unsaved')}</span><Button disabled={saving} onClick={reset}>{t('restaurants.form.cancel')}</Button><Button variant="primary" disabled={saving} onClick={() => void save()}>{t('restaurants.form.save')}</Button></div> : null}
  </div>;
}

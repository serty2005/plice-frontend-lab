import { useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import type { TaxProfile, TaxRule } from './';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { useUserProfile } from '../../shared/profile/UserProfileProvider';
import { useDraftGuard, useNavigationGuard } from '../../shared/navigation/DraftGuard';
import Button from '../../shared/ui/Button';
import DataTable from '../../shared/ui/DataTable';
import Field from '../../shared/ui/Field';
import MoneyInput from '../../shared/ui/MoneyInput';
import PercentInput from '../../shared/ui/PercentInput';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import Modal from '../../shared/ui/Modal';
import { currencySettingsForCode, formatMoneyMinor, type CurrencyFormatProfile } from '../../shared/utils/format';
import { formatBasisPoints } from './pricingForms';

type Payload = Record<string, unknown>;
type Props = { profiles: TaxProfile[]; rules: TaxRule[]; currencyProfiles: CurrencyFormatProfile[]; availableCurrencies: string[]; loading: boolean; error: unknown; onSaveProfile: (id: string, payload: Payload) => Promise<boolean>; onSaveRule: (id: string, payload: Payload) => Promise<boolean> };
type Editor = { kind: 'profile'; profile?: TaxProfile } | { kind: 'rule'; profile: TaxProfile; rule?: TaxRule };

/** Сетевые налоговые профили и ставки; ресторанные назначения находятся в settings/pricing. */
export default function TaxPackagePanel({ profiles, rules, currencyProfiles, availableCurrencies, loading, error, onSaveProfile, onSaveRule }: Props) {
  const { t } = useI18n(); const { identity } = useUserProfile(); const canManage = Boolean(identity?.organization_manage); const { requestNavigation } = useNavigationGuard();
  const [query, setQuery] = useState(''); const [profileId, setProfileId] = useState(''); const [editor, setEditor] = useState<Editor | null>(null);
  const profile = profiles.find((value) => value.id === profileId);
  const open = (next: Editor) => requestNavigation(() => setEditor(next));
  const close = () => { if (!loading) requestNavigation(() => setEditor(null)); };
  const openProfile = (value: TaxProfile) => { setProfileId(value.id); open({ kind: 'profile', profile: value }); };
  const openRule = (value: TaxRule) => { const owner = profiles.find((entry) => entry.id === value.tax_profile_id); if (owner) open({ kind: 'rule', profile: owner, rule: value }); };
  return <section className="space-y-4">
    <div className="ui-toolbar"><input className="ui-input max-w-xs" value={query} onChange={(event) => setQuery(event.target.value)} aria-label={t('catalogMenu.search.label')} placeholder={t('catalogMenu.search.placeholder')} />{canManage ? <Button icon={Plus} onClick={() => open({ kind: 'profile' })}>{t('pricing.taxPackage.actions.createProfile')}</Button> : null}</div>
    <DataTable rows={profiles.filter((value) => value.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()))} rowKey={(value) => value.id} emptyLabel={t('pricing.taxPackage.emptyProfiles')} onRowClick={openProfile} columns={[
      { key: 'name', header: t('pricing.taxPackage.fields.profileName'), render: (value) => <button type="button" className="ui-link text-left font-semibold" onClick={(event) => { event.stopPropagation(); openProfile(value); }}>{value.name}</button> },
      { key: 'currency', header: t('pricing.taxPackage.fields.currency'), render: (value) => value.currency_code || t('pricing.taxPackage.fields.noCurrency') },
      { key: 'exempt', header: t('pricing.taxPackage.fields.taxExempt'), render: (value) => t(value.tax_exempt ? 'common.yes' : 'common.no') },
      { key: 'status', header: t('catalog.items.fields.status'), render: (value) => t(`catalog.statuses.${value.status}`) },
    ]} />
    <div className="ui-toolbar"><h2 className="ui-section-heading">{t('pricing.taxPackage.fields.ruleName')}</h2><select className="ui-input max-w-xs" value={profileId} aria-label={t('pricing.taxPackage.fields.profileName')} onChange={(event) => setProfileId(event.target.value)}><option value="">{t('pricingNetwork.selectProfile')}</option>{profiles.map((value) => <option key={value.id} value={value.id}>{value.name}</option>)}</select>{canManage ? <Button icon={Plus} disabled={!profile || profile.status === 'archived'} onClick={() => { if (profile) open({ kind: 'rule', profile }); }}>{t('pricing.taxPackage.actions.createRule')}</Button> : null}</div>
    <DataTable rows={rules.filter((value) => (!profileId || value.tax_profile_id === profileId)).sort((a, b) => a.priority - b.priority)} rowKey={(value) => value.id} emptyLabel={t('pricing.taxPackage.emptyRules')} onRowClick={openRule} columns={[
      { key: 'name', header: t('pricing.taxPackage.fields.ruleName'), render: (value) => <button type="button" className="ui-link text-left font-semibold" onClick={(event) => { event.stopPropagation(); openRule(value); }}>{value.name}</button> },
      { key: 'profile', header: t('pricing.taxPackage.fields.profileName'), render: (value) => profiles.find((entry) => entry.id === value.tax_profile_id)?.name ?? '—' },
      { key: 'amount', header: t('pricing.taxPackage.fields.ratePercent'), align: 'right', render: (value) => value.kind === 'fixed' ? `${formatMoneyMinor(value.amount_minor, currencySettingsForCode(profiles.find((entry) => entry.id === value.tax_profile_id)?.currency_code, currencyProfiles))} ${t('pricing.taxPackage.labels.perUnit')}` : formatBasisPoints(value.rate_basis_points) },
      { key: 'moment', header: t('pricing.taxPackage.fields.calculationMoment'), render: (value) => t(`pricing.taxPackage.moments.${value.calculation_moment}`) },
      { key: 'mode', header: t('pricing.taxPackage.fields.mode'), render: (value) => t(`pricing.taxPackage.modes.${value.mode}`) },
      { key: 'priority', header: t('pricing.taxPackage.fields.priority'), align: 'right', render: (value) => value.priority },
      { key: 'status', header: t('catalog.items.fields.status'), render: (value) => t(`catalog.statuses.${value.status}`) },
    ]} />
    {editor?.kind === 'profile' ? <ProfileEditor key={editor.profile?.id ?? 'new-profile'} profile={editor.profile} currencies={currencyProfiles.filter((currency) => availableCurrencies.includes(currency.alpha_code) || currency.alpha_code === editor.profile?.currency_code)} loading={loading} error={error} canManage={canManage} onClose={close} onSave={async (payload) => { if (await onSaveProfile(editor.profile?.id ?? '', payload)) setEditor(null); }} /> : null}
    {editor?.kind === 'rule' ? <RuleEditor key={editor.rule?.id ?? `new-rule-${editor.profile.id}`} profile={editor.profile} rule={editor.rule} currencies={currencyProfiles} loading={loading} error={error} canManage={canManage} onClose={close} onSave={async (payload) => { if (await onSaveRule(editor.rule?.id ?? '', payload)) setEditor(null); }} /> : null}
  </section>;
}
type EditProps = { loading: boolean; error: unknown; canManage: boolean; currencies: CurrencyFormatProfile[]; onClose: () => void; onSave: (payload: Payload) => Promise<void> };
function StatusSelect({ id, value, onChange }: { id: string; value: string; onChange: (value: TaxProfile['status']) => void }) { const { t } = useI18n(); return <select id={id} className="ui-input" value={value} onChange={(event) => onChange(event.target.value as TaxProfile['status'])}>{['draft', 'published', 'archived'].map((status) => <option key={status} value={status}>{t(`catalog.statuses.${status}`)}</option>)}</select>; }
function ProfileEditor({ profile, currencies, loading, error, canManage, onClose, onSave }: EditProps & { profile?: TaxProfile }) {
  const { t } = useI18n(); const [initial] = useState(() => ({ name: profile?.name ?? '', tax_exempt: profile?.tax_exempt ?? false, currency_code: profile?.currency_code ?? '', status: profile?.status ?? 'published' })); const [values, setValues] = useState(initial); const pending = useRef(false);
  useDraftGuard(JSON.stringify(values) !== JSON.stringify(initial), () => setValues(initial));
  return <Modal width="lg" open title={profile?.name ?? t('pricing.taxPackage.modal.createProfileTitle')} closeLabel={t('common.cancel')} onClose={onClose}><form className="space-y-4" onSubmit={async (event) => { event.preventDefault(); if (pending.current || loading || !canManage || !values.name.trim()) return; pending.current = true; try { const { currency_code, status, ...payload } = values; await onSave(profile ? { ...payload, status } : { ...payload, ...(currency_code ? { currency_code } : {}) }); } finally { pending.current = false; } }}>
    {error ? <SafeErrorBanner error={error} /> : null}<p className="text-sm text-pos-text-secondary">{t('ux.networkPricingScope')}</p><fieldset className="space-y-4" disabled={loading || !canManage}>
      <Field label={t('pricing.taxPackage.fields.profileName')} htmlFor="tax-profile-name" required><input id="tax-profile-name" className="ui-input" required value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} /></Field>
      <label className="flex items-center gap-2"><input type="checkbox" checked={values.tax_exempt} onChange={(event) => setValues({ ...values, tax_exempt: event.target.checked })} />{t('pricing.taxPackage.fields.taxExempt')}</label>
      <Field label={t('pricing.taxPackage.fields.currency')} htmlFor="tax-profile-currency" hint={t('pricing.taxPackage.fields.currencyHelp')}><select id="tax-profile-currency" className="ui-input" disabled={Boolean(profile)} value={values.currency_code} onChange={(event) => setValues({ ...values, currency_code: event.target.value })}><option value="">{t('pricing.taxPackage.fields.noCurrency')}</option>{currencies.map((value) => <option key={value.alpha_code} value={value.alpha_code}>{value.alpha_code}</option>)}</select></Field>
      {profile ? <Field label={t('catalog.items.fields.status')} htmlFor="tax-profile-status"><StatusSelect id="tax-profile-status" value={values.status} onChange={(status) => setValues({ ...values, status })} /></Field> : null}
    </fieldset>{canManage ? <div className="ui-savebar"><Button variant="primary" type="submit" disabled={loading || !values.name.trim()}>{t('common.save')}</Button><Button disabled={loading} onClick={onClose}>{t('common.cancel')}</Button></div> : null}
  </form></Modal>;
}
function RuleEditor({ profile, rule, currencies, loading, error, canManage, onClose, onSave }: EditProps & { profile: TaxProfile; rule?: TaxRule }) {
  const { t } = useI18n(); const [initial] = useState(() => ({ name: rule?.name ?? '', kind: rule?.kind ?? 'percentage', rate_basis_points: rule?.rate_basis_points ?? 0, amount_minor: rule?.amount_minor ?? 0, calculation_moment: rule?.calculation_moment ?? 'before_discounts_surcharges', mode: rule?.mode ?? 'exclusive', priority: rule?.priority ?? 10, status: rule?.status ?? 'published' })); const [values, setValues] = useState(initial); const pending = useRef(false);
  useDraftGuard(JSON.stringify(values) !== JSON.stringify(initial), () => setValues(initial));
  const valid = Boolean(values.name.trim()) && Number.isInteger(values.priority) && values.priority > 0 && (values.kind === 'fixed' ? Boolean(profile.currency_code) && Number.isSafeInteger(values.amount_minor) && values.amount_minor > 0 : Number.isInteger(values.rate_basis_points) && values.rate_basis_points >= 0);
  return <Modal width="lg" open title={rule?.name ?? t('pricing.taxPackage.modal.createRuleTitle')} closeLabel={t('common.cancel')} onClose={onClose}><form className="space-y-4" onSubmit={async (event) => { event.preventDefault(); if (pending.current || loading || !canManage || !valid) return; pending.current = true; try { const { kind, mode, status, ...payload } = values; await onSave(rule ? { ...payload, status } : { ...payload, kind, mode, tax_profile_id: profile.id }); } finally { pending.current = false; } }}>
    {error ? <SafeErrorBanner error={error} /> : null}<p className="text-sm text-pos-text-secondary">{t('ux.networkPricingScope')}</p><p className="text-pos-text-muted">{profile.name}{profile.currency_code ? ` · ${profile.currency_code}` : ''}</p><fieldset className="space-y-4" disabled={loading || !canManage}>
      <Field label={t('pricing.taxPackage.fields.ruleName')} htmlFor="tax-rule-name" required><input id="tax-rule-name" className="ui-input" required value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} /></Field>
      <Field label={t('pricingNetwork.amountKind')} htmlFor="tax-rule-kind"><select id="tax-rule-kind" className="ui-input" disabled={Boolean(rule)} value={values.kind} onChange={(event) => setValues({ ...values, kind: event.target.value as TaxRule['kind'] })}><option value="percentage">{t('pricingNetwork.percentage')}</option><option value="fixed" disabled={!profile.currency_code}>{t('pricingNetwork.fixed')}</option></select></Field>
      <Field label={t(values.kind === 'fixed' ? 'pricingNetwork.fixed' : 'pricing.taxPackage.fields.ratePercent')} htmlFor="tax-rule-amount">{values.kind === 'fixed' ? <MoneyInput id="tax-rule-amount" valueMinor={values.amount_minor} currency={currencySettingsForCode(profile.currency_code, currencies)} onChangeMinor={(amount_minor) => setValues({ ...values, amount_minor })} disabled={loading || !canManage} /> : <PercentInput id="tax-rule-amount" valueBasisPoints={values.rate_basis_points} onChangeBasisPoints={(rate_basis_points) => setValues({ ...values, rate_basis_points })} disabled={loading || !canManage} />}</Field>
      <Field label={t('pricing.taxPackage.fields.calculationMoment')} htmlFor="tax-rule-moment"><select id="tax-rule-moment" className="ui-input" value={values.calculation_moment} onChange={(event) => setValues({ ...values, calculation_moment: event.target.value as TaxRule['calculation_moment'] })}>{(['before_discounts_surcharges', 'after_discounts_surcharges', 'final_order_total'] as const).map((value) => <option key={value} value={value}>{t(`pricing.taxPackage.moments.${value}`)}</option>)}</select></Field>
      <Field label={t('pricing.taxPackage.fields.mode')} htmlFor="tax-rule-mode"><select id="tax-rule-mode" className="ui-input" disabled={Boolean(rule)} value={values.mode} onChange={(event) => setValues({ ...values, mode: event.target.value as TaxRule['mode'] })}>{['exclusive', 'inclusive'].map((value) => <option key={value} value={value}>{t(`pricing.taxPackage.modes.${value}`)}</option>)}</select></Field>
      <Field label={t('pricing.taxPackage.fields.priority')} htmlFor="tax-rule-priority"><input id="tax-rule-priority" type="number" className="ui-input" min="1" step="1" value={values.priority} onChange={(event) => setValues({ ...values, priority: Number(event.target.value) })} /></Field>
      {rule ? <Field label={t('catalog.items.fields.status')} htmlFor="tax-rule-status"><StatusSelect id="tax-rule-status" value={values.status} onChange={(status) => setValues({ ...values, status })} /></Field> : null}
    </fieldset>{canManage ? <div className="ui-savebar"><Button variant="primary" type="submit" disabled={loading || !valid}>{t('common.save')}</Button><Button disabled={loading} onClick={onClose}>{t('common.cancel')}</Button></div> : null}
  </form></Modal>;
}

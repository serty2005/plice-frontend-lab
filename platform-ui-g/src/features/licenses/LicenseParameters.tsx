import { licenseModuleIDs } from './api';
import { useI18n } from '../../shared/i18n/I18nProvider';

export interface LicenseParametersValue { modules: string[]; issuedAt: string; expiresAt: string; }

/** LicenseParameters использует существующий module catalog и явный коммерческий срок. */
export function LicenseParameters({ value, onChange, disabled }: { value: LicenseParametersValue; onChange: (value: LicenseParametersValue) => void; disabled: boolean }) {
  const { t } = useI18n();
  return <fieldset disabled={disabled}>
    <legend>{t('license.modules')}</legend>
    <label><span>{t('license.issuedAt')}</span><input type="datetime-local" step="1" required value={value.issuedAt} onChange={(event) => onChange({ ...value, issuedAt: event.target.value })} /></label>
    <label><span>{t('license.expiresAt')}</span><input type="datetime-local" step="1" required min={value.issuedAt} value={value.expiresAt} onChange={(event) => onChange({ ...value, expiresAt: event.target.value })} /></label>
    <div className="license-module-options">{licenseModuleIDs.map((id) => <label key={id}><input type="checkbox" checked={value.modules.includes(id)} onChange={(event) => onChange({ ...value, modules: event.target.checked ? [...value.modules, id] : value.modules.filter((module) => module !== id) })} /><span>{t(`licenseModules.${id}`)}</span></label>)}</div>
  </fieldset>;
}

/** licenseParametersToIntent не подставляет default dates и проверяет порядок периода. */
export function licenseParametersToIntent(value: LicenseParametersValue): { entitlements: Record<string, boolean>; issued_at: string; expires_at: string } | null {
  const issued = new Date(value.issuedAt), expires = new Date(value.expiresAt);
  if (!Number.isFinite(issued.getTime()) || !Number.isFinite(expires.getTime()) || expires <= issued || value.modules.length === 0) return null;
  return { entitlements: Object.fromEntries(licenseModuleIDs.map((id) => [id, value.modules.includes(id)])), issued_at: issued.toISOString(), expires_at: expires.toISOString() };
}

/** toLocalLicenseDate сохраняет момент времени при отображении datetime-local. */
export function toLocalLicenseDate(date?: string): string {
  if (!date) return '';
  const parsed = new Date(date);
  return new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60_000).toISOString().slice(0, 19);
}

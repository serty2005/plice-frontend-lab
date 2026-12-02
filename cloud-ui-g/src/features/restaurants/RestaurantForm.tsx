import { useEffect, useState } from "react";
import {
  useDraftGuard,
  useNavigationGuard,
} from "../../shared/navigation/DraftGuard";
import {
  CountrySelect,
  type Currency,
  findTimezoneEntry,
  TimezoneSelect,
  useTimezoneCatalog,
  useRestaurantCountries,
} from "../reference";
import type { Restaurant } from "../organization";
import type { LegalEntity } from "../finance";
import { useI18n } from "../../shared/i18n/I18nProvider";
import Button from "../../shared/ui/Button";
import Field, { fieldControlClass } from "../../shared/ui/Field";
import {
  businessDayBoundaryOptions,
  businessDayModeOptions,
  includeCurrentOption,
  type TechnicalOption,
} from "../../shared/technicalReferences";
import RestaurantLegalEntities, {
  hasLegalEntityCurrencyMismatch,
} from "./RestaurantLegalEntities";

export type RestaurantFormValues = {
  name: string;
  timezone: string;
  country_code?: string;
  currency: string;
  business_day_mode: string;
  business_day_boundary_local_time: string;
  status: "active" | "archived";
  legal_entity_ids?: string[];
};
type RestaurantFormProps = {
  mode: "create" | "edit";
  initial?: Restaurant | null;
  disabled?: boolean;
  currencies?: Currency[];
  onSubmit: (values: RestaurantFormValues) => Promise<void>;
  onCancel?: () => void;
  settings?: boolean;
  currencyLocked?: boolean;
  canManageLegalEntities?: boolean;
  legalEntities?: LegalEntity[];
  legalEntitiesLoading?: boolean;
  legalEntitiesError?: unknown;
  onReloadLegalEntities?: () => void;
};
export const defaultRestaurantValues: RestaurantFormValues = {
  name: "",
  timezone: "Asia/Jakarta",
  currency: "IDR",
  business_day_mode: "standard",
  business_day_boundary_local_time: "04:00",
  status: "active",
  legal_entity_ids: [],
};

export function buildCreateRestaurantPayload(values: RestaurantFormValues) {
  const { status: _status, ...payload } = values;
  return { ...payload, country_code: payload.country_code || undefined };
}

// Неизменённый ordered набор не является командой замены: сохраняем в том числе
// отложенные legacy-связи и независимую ревизию другого редактора.
export function buildUpdateRestaurantPayload(
  values: RestaurantFormValues,
  initial: Restaurant,
) {
  const { currency: _currency, legal_entity_ids, country_code, ...fields } = values;
  const payload = country_code && country_code !== initial.country_code
    ? { ...fields, country_code }
    : fields;
  if (
    legal_entity_ids === undefined ||
    JSON.stringify(legal_entity_ids) === JSON.stringify(initial.legal_entity_ids ?? [])
  ) return payload;
  return {
    ...payload,
    legal_entity_ids,
    expected_legal_entities_revision: initial.legal_entities_revision ?? 0,
  };
}

export default function RestaurantForm({
  mode,
  initial,
  disabled = false,
  currencies = [],
  onSubmit,
  onCancel,
  settings = false,
  currencyLocked = false,
  canManageLegalEntities = false,
  legalEntities = [],
  legalEntitiesLoading = false,
  legalEntitiesError,
  onReloadLegalEntities,
}: RestaurantFormProps) {
  const { t } = useI18n();
  const { values, setValues, snapshot } = useRestaurantDraft(initial);
  const countries = useRestaurantCountries();
  const countryCode = values.country_code ?? (mode === "create" ? countries.options?.default_country_code : undefined);
  const dirty = JSON.stringify(values) !== JSON.stringify(snapshot);
  useDraftGuard(dirty, () => setValues(snapshot));
  const ids = values.legal_entity_ids ?? [];
  const currencyMismatch = hasLegalEntityCurrencyMismatch(
    ids,
    legalEntities,
    values.currency,
  );
  const submitDisabled =
    disabled ||
    !values.name.trim() ||
    currencyMismatch ||
    (mode === "create" && !countryCode) ||
    (mode === "edit" && !dirty);
  const change = (key: keyof RestaurantFormValues, value: string) =>
    setValues((previous) => ({ ...previous, [key]: value }));
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!submitDisabled)
          void onSubmit({ ...values, name: values.name.trim(), country_code: countryCode });
      }}
    >
      <Field
        label={t("restaurants.form.name")}
        htmlFor="restaurant-name"
        required
      >
        <input
          id="restaurant-name"
          value={values.name}
          onChange={(event) => change("name", event.target.value)}
          className={fieldControlClass()}
          disabled={disabled}
        />
      </Field>
      <RestaurantLocationFields
        values={values}
        onChange={change}
        mode={mode}
        countryCode={countryCode}
        countries={countries}
        currencies={currencies}
        disabled={disabled}
        currencyLocked={currencyLocked}
      />
      <RestaurantLegalEntities
        canManage={canManageLegalEntities}
        value={ids}
        entities={legalEntities}
        currency={values.currency}
        disabled={disabled}
        loading={legalEntitiesLoading}
        error={legalEntitiesError}
        onReload={onReloadLegalEntities}
        onChange={(legal_entity_ids) =>
          setValues((current) => ({ ...current, legal_entity_ids }))
        }
      />
      <RestaurantBusinessDayFields
        values={values}
        onChange={change}
        disabled={disabled}
      />
      <RestaurantFormActions
        mode={mode}
        settings={settings}
        dirty={dirty}
        disabled={disabled}
        submitDisabled={submitDisabled}
        onCancel={onCancel}
        onReset={() => setValues(snapshot)}
      />
    </form>
  );
}

function useRestaurantDraft(initial?: Restaurant | null) {
  const [values, setValues] = useState<RestaurantFormValues>(
    defaultRestaurantValues,
  );
  const snapshot = initial
    ? toRestaurantFormValues(initial)
    : defaultRestaurantValues;
  useEffect(() => {
    setValues(
      initial ? toRestaurantFormValues(initial) : defaultRestaurantValues,
    );
  }, [initial]);
  return { values, setValues, snapshot };
}

type FieldsProps = {
  values: RestaurantFormValues;
  onChange: (key: keyof RestaurantFormValues, value: string) => void;
  disabled: boolean;
};
function RestaurantLocationFields({
  values,
  onChange,
  disabled,
  mode,
  countryCode,
  countries,
  currencies,
  currencyLocked,
}: FieldsProps & {
  mode: "create" | "edit";
  countryCode?: string;
  countries: ReturnType<typeof useRestaurantCountries>;
  currencies: Currency[];
  currencyLocked: boolean;
}) {
  const { t } = useI18n();
  const catalog = useTimezoneCatalog();
  const entry = findTimezoneEntry(catalog.entries, values.timezone);
  const hint = timezoneHint(
    values.timezone,
    entry?.primary,
    catalog.loading,
    Boolean(catalog.error),
    t,
  );
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Field
        label={t("restaurants.form.timezone")}
        htmlFor="restaurant-timezone"
        hint={hint}
      >
        <TimezoneSelect
          id="restaurant-timezone"
          label={t("restaurants.form.timezone")}
          value={values.timezone}
          onChange={(zone) => onChange("timezone", zone)}
          disabled={disabled}
        />
      </Field>
      <Field
        label={t("restaurants.form.country")}
        htmlFor="restaurant-country"
        hint={countries.failed ? t("restaurants.form.countryLoadFailed") : undefined}
        required={mode === "create"}
      >
        <CountrySelect
          id="restaurant-country"
          value={countryCode ?? ""}
          codes={countries.options?.country_codes ?? []}
          loading={countries.loading}
          onChange={(code) => onChange("country_code", code)}
          disabled={disabled || countries.failed}
        />
      </Field>
      <Field
        label={t("restaurants.form.currency")}
        htmlFor="restaurant-currency"
        hint={
          mode === "edit" || currencyLocked
            ? t("restaurantWorkspace.currencyLocked")
            : undefined
        }
      >
        {mode === "edit" ? (
          <div
            id="restaurant-currency"
            className="flex h-7 items-center font-mono text-pos-text-primary"
          >
            {values.currency}
          </div>
        ) : (
          <select
            id="restaurant-currency"
            value={values.currency}
            onChange={(event) => onChange("currency", event.target.value)}
            className={fieldControlClass()}
            disabled={disabled || currencyLocked}
          >
            {currencyOptions(values.currency, currencies).map((currency) => (
              <option key={currency.alpha_code} value={currency.alpha_code}>
                {currency.alpha_code} · {currency.display_name}
              </option>
            ))}
          </select>
        )}
      </Field>
    </div>
  );
}

function timezoneHint(
  value: string,
  primary: string | undefined,
  loading: boolean,
  failed: boolean,
  t: (key: string) => string,
) {
  // Подсказка называет сохранённый alias, а не переименовывает его в primary.
  if (primary && primary !== value)
    return t("timezoneCatalog.storedAs").replace("{name}", value);
  if (!loading && !failed && !primary && value)
    return t("timezoneCatalog.outsideHint");
  return undefined;
}

function RestaurantBusinessDayFields({
  values,
  onChange,
  disabled,
}: FieldsProps) {
  const { t } = useI18n();
  const modes = includeCurrentOption(
    businessDayModeOptions,
    values.business_day_mode,
    "technical.businessDayModes",
  );
  const boundaries = includeCurrentOption(
    businessDayBoundaryOptions,
    values.business_day_boundary_local_time,
    "technical.businessDayBoundaries",
  );
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Field
        label={t("restaurants.form.businessDayMode")}
        htmlFor="restaurant-business-day-mode"
      >
        <select
          id="restaurant-business-day-mode"
          value={values.business_day_mode}
          onChange={(event) =>
            onChange("business_day_mode", event.target.value)
          }
          className={fieldControlClass()}
          disabled={disabled}
        >
          {modes.map((option) => (
            <option key={option.value} value={option.value}>
              {renderTechnicalOption(option, t)}
            </option>
          ))}
        </select>
      </Field>
      <Field
        label={t("restaurants.form.businessDayBoundary")}
        htmlFor="restaurant-business-day-boundary"
      >
        <select
          id="restaurant-business-day-boundary"
          value={values.business_day_boundary_local_time}
          onChange={(event) =>
            onChange("business_day_boundary_local_time", event.target.value)
          }
          className={fieldControlClass()}
          disabled={disabled}
        >
          {boundaries.map((option) => (
            <option key={option.value} value={option.value}>
              {renderTechnicalOption(option, t)}
            </option>
          ))}
        </select>
      </Field>
    </div>
  );
}

function RestaurantFormActions({
  mode,
  settings,
  dirty,
  disabled,
  submitDisabled,
  onCancel,
  onReset,
}: {
  mode: "create" | "edit";
  settings: boolean;
  dirty: boolean;
  disabled: boolean;
  submitDisabled: boolean;
  onCancel?: () => void;
  onReset: () => void;
}) {
  const { t } = useI18n();
  const { requestNavigation } = useNavigationGuard();
  if (settings && !dirty) return null;
  return (
    <div
      className={
        settings
          ? "ring-savebar"
          : "flex flex-wrap justify-end gap-2 border-t border-pos-border pt-4"
      }
    >
      {settings ? (
        <span className="mr-auto text-xs text-pos-text-secondary">
          {t("restaurantWorkspace.unsaved")}
        </span>
      ) : null}
      {onCancel ? (
        <Button
          onClick={() => (settings ? onReset() : requestNavigation(onCancel))}
          disabled={disabled}
        >
          {t("restaurants.form.cancel")}
        </Button>
      ) : null}
      <Button type="submit" variant="primary" disabled={submitDisabled}>
        {mode === "create"
          ? t("restaurants.form.create")
          : t("restaurants.form.save")}
      </Button>
    </div>
  );
}

function currencyOptions(current: string, currencies: Currency[]) {
  const active = currencies.filter((currency) => currency.active);
  if (!current || active.some((currency) => currency.alpha_code === current))
    return active;
  return [
    { alpha_code: current, display_name: current, active: true } as Currency,
    ...active,
  ];
}

function renderTechnicalOption(
  option: TechnicalOption,
  t: (key: string) => string,
) {
  if (option.label) return option.label;
  if (!option.labelKey) return option.value;
  const translated = t(option.labelKey);
  return translated === option.labelKey ? option.value : translated;
}

/** Извлекает редактируемые поля; неизвестные сохранённые LE IDs не отбрасываются. */
export function toRestaurantFormValues(
  restaurant: Restaurant,
): RestaurantFormValues {
  return {
    name: restaurant.name,
    timezone: restaurant.timezone,
    country_code: restaurant.country_code,
    currency: restaurant.currency,
    business_day_mode: restaurant.business_day_mode,
    business_day_boundary_local_time:
      restaurant.business_day_boundary_local_time,
    status: restaurant.status,
    legal_entity_ids: restaurant.legal_entity_ids ?? [],
  };
}

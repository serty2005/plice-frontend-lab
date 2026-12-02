import { ArrowDown, ArrowUp, X } from "lucide-react";
import type { LegalEntity } from "../finance";
import { useI18n } from "../../shared/i18n/I18nProvider";
import Button, { IconButton } from "../../shared/ui/Button";
import EntityLookup from "../../shared/ui/EntityLookup";
import { useNavigationGuard } from "../../shared/navigation/DraftGuard";
import Field from "../../shared/ui/Field";
import SafeErrorBanner from "../../shared/ui/SafeErrorBanner";

type Props = {
  canManage?: boolean;
  value: string[];
  entities: LegalEntity[];
  currency: string;
  disabled?: boolean;
  loading?: boolean;
  error?: unknown;
  onReload?: () => void;
  onChange: (ids: string[]) => void;
};

/** Порядок — часть restaurant command: первый выбранный ID задаёт default расхода. */
export default function RestaurantLegalEntities({
  canManage = false,
  value,
  entities,
  currency,
  disabled = false,
  loading = false,
  error,
  onReload,
  onChange,
}: Props) {
  const { t } = useI18n();
  const available = availableLegalEntities(entities, value, currency);
  return (
    <Field
      label={t("restaurants.form.legalEntities")}
      htmlFor="restaurant-legal-entities"
      hint={t("restaurants.form.legalEntitiesHint")}
    >
      <div className="space-y-2">
        {error ? (
          <div className="space-y-2">
            <SafeErrorBanner error={error} />
            {onReload ? (
              <Button onClick={onReload}>{t("ui.retry")}</Button>
            ) : null}
          </div>
        ) : null}
        <EmptyLegalEntityOptions canManage={canManage} loading={loading} error={error} availableCount={available.length} selectedCount={value.length} />
        <EntityLookup
          id="restaurant-legal-entities"
          value={null}
          items={available}
          getKey={(entity) => entity.id}
          getTextValue={legalEntityName}
          onChange={(entity) => {
            if (entity && !disabled) onChange([...value, entity.id]);
          }}
          placeholder={t("restaurants.form.addLegalEntity")}
          inputLabel={t("restaurants.form.legalEntities")}
          openLabel={t("entityLookup.open")}
          featuredLabel={t("entityLookup.featured")}
          resultsLabel={t("entityLookup.results")}
          loadingLabel={t("entityLookup.loading")}
          emptyLabel={t("restaurants.form.noLegalEntities")}
          disabled={disabled || Boolean(error)}
          loading={loading}
        />
        <ol
          className="flex flex-wrap gap-2"
          aria-label={t("restaurants.form.legalEntities")}
        >
          {value.map((id, index) => (
            <SelectedLegalEntity
              key={id}
              id={id}
              index={index}
              total={value.length}
              name={
                legalEntityName(entities.find((entity) => entity.id === id)) ||
                id
              }
              disabled={disabled}
              onRemove={() => onChange(value.filter((item) => item !== id))}
              onMove={(direction) =>
                onChange(moveLegalEntity(value, index, direction))
              }
            />
          ))}
        </ol>
        {hasLegalEntityCurrencyMismatch(value, entities, currency) ? (
          <p role="alert" className="text-xs text-pos-danger">
            {t("restaurants.form.legalEntityCurrencyMismatch")}
          </p>
        ) : null}
      </div>
    </Field>
  );
}

function availableLegalEntities(
  entities: LegalEntity[],
  selected: string[],
  currency: string,
) {
  return entities.filter(
    (entity) =>
      entity.active &&
      (!entity.binding_currency_code || entity.binding_currency_code === currency) &&
      !selected.includes(entity.id),
  );
}

function SelectedLegalEntity({
  id,
  name,
  index,
  total,
  disabled,
  onRemove,
  onMove,
}: {
  id: string;
  name: string;
  index: number;
  total: number;
  disabled: boolean;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
}) {
  const { t } = useI18n();
  const label = (key: string) =>
    t("restaurants.form." + key).replace("{name}", name);
  return (
    <li
      data-legal-entity-id={id}
      className="flex max-w-full items-center gap-1 rounded border border-pos-border bg-pos-surface-raised px-2 py-1"
    >
      <span className="min-w-0 break-words text-xs">{name}</span>
      {index === 0 ? (
        <span className="text-[11px] text-pos-accent">
          {t("restaurants.form.defaultLegalEntity")}
        </span>
      ) : null}
      <IconButton
        icon={ArrowUp}
        label={label("moveLegalEntityUp")}
        disabled={disabled || index === 0}
        onClick={() => onMove(-1)}
      />
      <IconButton
        icon={ArrowDown}
        label={label("moveLegalEntityDown")}
        disabled={disabled || index === total - 1}
        onClick={() => onMove(1)}
      />
      <IconButton
        icon={X}
        label={label("removeLegalEntity")}
        disabled={disabled}
        onClick={onRemove}
      />
    </li>
  );
}

function legalEntityName(entity?: LegalEntity): string {
  return entity ? entity.display_name || entity.legal_name : "";
}

function moveLegalEntity(
  ids: string[],
  index: number,
  direction: -1 | 1,
): string[] {
  const next = [...ids];
  const target = index + direction;
  // Краевые действия отключены контролом; выбранный index приходит из его текущего списка.
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** Неизвестный сохранённый ID остаётся в draft; backend проверяет его при записи. */
export function hasLegalEntityCurrencyMismatch(
  ids: string[],
  entities: LegalEntity[],
  currency: string,
): boolean {
  return entities.some(
    (entity) =>
      ids.includes(entity.id) &&
      Boolean(entity.binding_currency_code) &&
      entity.binding_currency_code !== currency,
  );
}

function EmptyLegalEntityOptions({ canManage, loading, error, availableCount, selectedCount }: {
  canManage: boolean; loading: boolean; error: unknown; availableCount: number; selectedCount: number;
}) {
  const { t } = useI18n();
  const { requestNavigation } = useNavigationGuard();
  if (loading || error || availableCount > 0 || selectedCount > 0) return null;
  return <div className="space-y-1 text-xs text-pos-text-secondary">
    <p>{t('restaurants.form.noLegalEntities')}</p>
    <p>{t('restaurants.form.legalEntitiesOptional')}</p>
    {canManage ? <a href="?route=references&tab=legal-entities" className="text-pos-accent underline"
      onClick={(event) => {
        event.preventDefault();
        requestNavigation(() => window.location.assign('?route=references&tab=legal-entities'));
      }}>{t('restaurants.form.openLegalEntities')}</a>
      : <p>{t('restaurants.form.legalEntitiesContactManager')}</p>}
  </div>;
}

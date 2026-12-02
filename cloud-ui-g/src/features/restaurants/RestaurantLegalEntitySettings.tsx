import { useState } from "react";
import {
  financeApi,
  restaurantLegalEntitiesSchema,
  useFinanceCommand,
  useFinanceData,
  type LegalEntity,
} from "../finance";
import type { Restaurant } from "../organization";
import type { z } from "zod";
import { useI18n } from "../../shared/i18n/I18nProvider";
import {
  useDraftGuard,
  useNavigationGuard,
} from "../../shared/navigation/DraftGuard";
import Button from "../../shared/ui/Button";
import LoadingSkeleton from "../../shared/ui/LoadingSkeleton";
import Modal from "../../shared/ui/Modal";
import SafeErrorBanner from "../../shared/ui/SafeErrorBanner";
import RestaurantLegalEntities, {
  hasLegalEntityCurrencyMismatch,
} from "./RestaurantLegalEntities";

type Bindings = z.infer<typeof restaurantLegalEntitiesSchema>;
type BindingCommand = ReturnType<typeof useFinanceCommand>;
type Catalog = {
  data: LegalEntity[] | null;
  loading: boolean;
  error: unknown;
  reload: () => void;
};
type Props = {
  restaurant: Restaurant;
  catalog: Catalog;
  canManage: boolean;
  canView: boolean;
  onChanged: (bindings: Bindings) => void;
};

/** Менеджер меняет только M:N привязки; полномочия самого ресторана не расширяются. */
export default function RestaurantLegalEntitySettings(props: Props) {
  const { t } = useI18n();
  const names = selectedEntityNames(
    props.restaurant.legal_entity_ids ?? [],
    props.catalog.data ?? [],
  );
  return (
    <section className="ring-section space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3>{t("restaurants.form.legalEntities")}</h3>
        {props.canManage && props.canView ? (
          <BindingsManagement {...props} />
        ) : null}
      </div>
      <p className="text-xs text-pos-text-secondary">
        {t("restaurants.form.legalEntitiesHint")}
      </p>
      <ol className="space-y-1 text-sm">
        {names.map((name, index) => (
          <li key={props.restaurant.legal_entity_ids![index]}>
            {name}
            {index === 0 ? (
              <span className="ml-2 text-xs text-pos-accent">
                {t("restaurants.form.defaultLegalEntity")}
              </span>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}

function selectedEntityNames(ids: string[], entities: LegalEntity[]) {
  return ids.map((id) => {
    const entity = entities.find((item) => item.id === id);
    return entity?.display_name || entity?.legal_name || id;
  });
}

// Состояние редактора принадлежит grant surface и исчезает вместе с правом manage/view.
function BindingsManagement(props: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const { requestNavigation } = useNavigationGuard();
  const mutation = useFinanceCommand(
    "restaurant-bindings:" + props.restaurant.id,
  );
  return (
    <>
      <Button onClick={() => setOpen(true)} disabled={mutation.pending}>
        {t("restaurants.form.editLegalEntities")}
      </Button>
      {open ? (
        <Modal
          open
          title={t("restaurants.form.editLegalEntities")}
          closeLabel={t("restaurants.form.cancel")}
          onClose={() => {
            if (!mutation.pending) requestNavigation(() => setOpen(false));
          }}
          width="lg"
        >
          <BindingsEditor
            {...props}
            mutation={mutation}
            onClose={() => setOpen(false)}
          />
        </Modal>
      ) : null}
    </>
  );
}

function BindingsEditor(
  props: Props & { mutation: BindingCommand; onClose: () => void },
) {
  const { t } = useI18n();
  const resource = useFinanceData(props.restaurant.id, true, () =>
    financeApi.restaurantLegalEntities(props.restaurant.id),
  );
  const { requestNavigation } = useNavigationGuard();
  if (resource.loading) return <LoadingSkeleton cards={1} />;
  if (resource.error)
    return (
      <>
        <SafeErrorBanner error={resource.error} />
        <Button onClick={resource.reload}>{t("ui.retry")}</Button>
      </>
    );
  if (!resource.data) return null;
  return (
    <BindingsForm
      key={resource.data.revision}
      {...props}
      initial={resource.data}
      onReload={() => requestNavigation(resource.reload)}
    />
  );
}

function BindingsForm({
  initial,
  restaurant,
  catalog,
  onChanged,
  onClose,
  onReload,
  mutation,
}: Props & {
  initial: Bindings;
  onClose: () => void;
  onReload: () => void;
  mutation: BindingCommand;
}) {
  const { t } = useI18n();
  const [value, setValue] = useState(initial.legal_entity_ids);
  const dirty =
    JSON.stringify(value) !== JSON.stringify(initial.legal_entity_ids);
  const markSaved = useDraftGuard(dirty);
  const { requestNavigation } = useNavigationGuard();
  const blocked =
    mutation.pending ||
    !dirty ||
    hasLegalEntityCurrencyMismatch(
      value,
      catalog.data ?? [],
      restaurant.currency,
    );
  async function save() {
    if (blocked) return;
    const result = await mutation.run(
      "restaurants/" + encodeURIComponent(restaurant.id) + "/legal-entities",
      "PUT",
      { legal_entity_ids: value, expected_revision: initial.revision },
      restaurantLegalEntitiesSchema,
    );
    if (result) {
      markSaved();
      onChanged(result);
      onClose();
    }
  }
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      {mutation.error ? (
        <div className="space-y-2">
          <SafeErrorBanner error={mutation.error} />
          <Button onClick={onReload}>{t("ui.retry")}</Button>
        </div>
      ) : null}
      <RestaurantLegalEntities
        value={value}
        onChange={setValue}
        entities={catalog.data ?? []}
        currency={restaurant.currency}
        disabled={mutation.pending}
        loading={catalog.loading}
        error={catalog.error}
        onReload={catalog.reload}
      />
      <div className="flex justify-end gap-2">
        <Button
          onClick={() => requestNavigation(onClose)}
          disabled={mutation.pending}
        >
          {t("restaurants.form.cancel")}
        </Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          {t("restaurants.form.save")}
        </Button>
      </div>
    </form>
  );
}

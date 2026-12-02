import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import {
  Archive,
  CreditCard,
  DoorOpen,
  Monitor,
  Plus,
  Printer,
  RefreshCw,
  Send,
  Settings2,
  SlidersHorizontal,
  Truck,
  UtensilsCrossed,
} from "lucide-react";
import {
  archiveRestaurant,
  getRestaurant,
  updateRestaurant,
  type Restaurant,
} from "../organization";
import type { Currency } from "../reference";
import {
  financeApi,
  useFinanceData,
  type restaurantLegalEntitiesSchema,
} from "../finance";
import type { z } from "zod";
import { listRestaurantDevices, type RestaurantEdgeNode } from "../terminal";
import { FloorPage } from "../floor";
import OperationalUnitsPanel from "./OperationalUnitsPanel";
import RestaurantForm, {
  buildUpdateRestaurantPayload,
  type RestaurantFormValues,
} from "./RestaurantForm";
import RestaurantPaymentSettings from "./RestaurantPaymentSettings";
import RestaurantPricingSettings from "./RestaurantPricingSettings";
import RestaurantPrintSettings from "./RestaurantPrintSettings";
import RestaurantPOSBehaviorSettings from "./RestaurantPOSBehaviorSettings";
import RestaurantWarehouses from "./RestaurantWarehouses";
import RestaurantLegalEntitySettings from "./RestaurantLegalEntitySettings";
import { useI18n } from "../../shared/i18n/I18nProvider";
import { useNavigationGuard } from "../../shared/navigation/DraftGuard";
import Button from "../../shared/ui/Button";
import EmptyState from "../../shared/ui/EmptyState";
import SafeErrorBanner from "../../shared/ui/SafeErrorBanner";
import Modal from "../../shared/ui/Modal";
import ConfirmDialog from "../../shared/ui/ConfirmDialog";
import Toast, { useToast } from "../../shared/ui/Toast";
import { useRestaurantCreation, type CreateOutcome } from "./useRestaurantCreation";
import { useSubmitLock } from "../../shared/ui/useSubmitLock";

export const restaurantSections = [
  "main",
  "floor",
  "kitchen",
  "pos",
  "payment",
  "pricing",
  "delivery",
  "print",
  "notify",
  "sync",
] as const;
export type RestaurantSettingsSection = (typeof restaurantSections)[number];
const sectionIcons = {
  main: Settings2,
  floor: DoorOpen,
  kitchen: UtensilsCrossed,
  pos: Monitor,
  payment: CreditCard,
  pricing: SlidersHorizontal,
  delivery: Truck,
  print: Printer,
  notify: Send,
  sync: RefreshCw,
};
const sectionEntitlements: Partial<Record<RestaurantSettingsSection, string>> =
  {
    floor: "table-mode",
    kitchen: "kitchen-mode",
    delivery: "delivery",
    notify: "telegram-worker",
  };

/** Секция доступна только при лицензии и существующем праве сотрудника. */
export function canOpenRestaurantSection(
  value: RestaurantSettingsSection,
  entitlements: Record<string, boolean>,
  canManageRestaurant: boolean,
  canManageEdgeDevices: boolean,
  isSystemAccount: boolean,
  canManageLegalEntities = false,
) {
  if (value === "delivery" || value === "notify" || value === "sync") return false;
  return (
    (!sectionEntitlements[value] ||
      Boolean(entitlements[sectionEntitlements[value]!])) &&
    (value === "pos"
      ? canManageEdgeDevices || canManageRestaurant
      : value === "main"
          ? canManageRestaurant || canManageLegalEntities
          : canManageRestaurant)
  );
}

type Props = {
  restaurants: Restaurant[];
  currencies: Currency[];
  onReload: () => Promise<void | boolean>;
  isSystemAccount?: boolean;
  canManageEdgeDevices?: boolean;
  canManageDeliveryAssignment?: boolean;
  canManageWarehouses?: boolean;
  canManageLegalEntities?: boolean;
  canViewLegalEntities?: boolean;
  selectedRestaurantId?: string;
  onSelectRestaurant?: (id: string) => void;
  entitlements?: Record<string, boolean>;
  section?: RestaurantSettingsSection;
  onSectionChange?: (section: RestaurantSettingsSection) => void;
  onOpenFloorPlanInFloor?: (floorPlanId: string) => void;
  highlightFloorPlanId?: string;
};

// RestaurantWorkspace объединяет реальные ресторанные настройки в адресуемые секции.
// Каждая форма сохраняет свой API scope; смена секции и ресторана защищает drafts.
export default function RestaurantWorkspace({
  restaurants,
  currencies,
  onReload,
  isSystemAccount = false,
  canManageEdgeDevices = false,
  canManageDeliveryAssignment = false,
  canManageWarehouses = false,
  canManageLegalEntities = false,
  canViewLegalEntities = false,
  selectedRestaurantId = "",
  onSelectRestaurant = () => {},
  entitlements = {},
  section = "main",
  onSectionChange = () => {},
  onOpenFloorPlanInFloor = () => {},
  highlightFloorPlanId = "",
}: Props) {
  const { t } = useI18n();
  const { requestNavigation } = useNavigationGuard();
  const { toastMessage, showToast } = useToast();
  const [creating, setCreating] = useState(false);
  const [editingMain, setEditingMain] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [floorVersion, setFloorVersion] = useState(0);
  const [sectionVersion, setSectionVersion] = useState(0);
  const [deviceVersion, setDeviceVersion] = useState(0);
  const deviceChanged = useCallback(
    () => setDeviceVersion((version) => version + 1),
    [],
  );
  const loaded = useRestaurantSnapshot(
    selectedRestaurantId,
    canManageEdgeDevices,
    deviceVersion,
    setError,
  );
  const restaurant = selectedRestaurant(
    loaded.snapshot,
    restaurants,
    selectedRestaurantId,
  );
  const legalEntities = useFinanceData(
    "restaurant-legal-entities:" + canViewLegalEntities,
    canViewLegalEntities && (creating || editingMain || section === "main"),
    (signal) => financeApi.entities(undefined, signal),
  );
  const commands = useRestaurantCommands({
    restaurant,
    canManage: canManageDeliveryAssignment,
    onReload,
    setError,
    onSaved: (persisted) => {
      loaded.setSnapshot(persisted);
      setEditingMain(false);
      legalEntities.reload();
    },
    onSaveComplete: () => showToast(t("restaurantWorkspace.saved")),
    onCreated: (created) => {
      setCreating(false);
      onSelectRestaurant(created.id);
      onSectionChange("pos");
      legalEntities.reload();
      showToast(t("restaurantWorkspace.saved"));
    },
    onArchived: () => {
      setArchiveOpen(false);
      onSelectRestaurant("");
    },
  });
  useEffect(() => {
    setEditingMain(false);
  }, [selectedRestaurantId, section]);
  useManagementEditorRevoke(
    canManageDeliveryAssignment,
    setCreating,
    setEditingMain,
    setArchiveOpen,
  );
  function legalEntitiesChanged(
    bindings: z.infer<typeof restaurantLegalEntitiesSchema>,
  ) {
    if (!restaurant) return;
    loaded.setSnapshot({
      ...restaurant,
      legal_entity_ids: bindings.legal_entity_ids,
      legal_entities_revision: bindings.revision,
    });
    // Winning receipt может быть replay старой revision; текущий порядок перечитывается отдельно.
    loaded.reload();
    legalEntities.reload();
    void onReload().catch(setError);
  }
  const access = (value: RestaurantSettingsSection) =>
    canOpenRestaurantSection(
      value,
      entitlements,
      canManageDeliveryAssignment,
      canManageEdgeDevices,
      isSystemAccount,
      canManageLegalEntities,
    );
  return (
    <div className="min-w-0 space-y-4">
      <RestaurantContext
        restaurants={restaurants}
        selectedId={selectedRestaurantId}
        canManage={canManageDeliveryAssignment}
        onSelect={(id) => requestNavigation(() => onSelectRestaurant(id))}
        onCreate={() =>
          requestNavigation(() => {
            commands.resetCreate();
            setCreating(true);
          })
        }
      />
      {error && !creating ? <SafeErrorBanner error={error} /> : null}
      {restaurant ? (
        <>
          <RestaurantHeading
            restaurant={restaurant}
            devices={loaded.devices}
            canManageDevices={canManageEdgeDevices}
          />
          <div className="restaurant-settings-layout">
            <RestaurantSettingsNavigation
              section={section}
              sections={restaurantSections.filter(access)}
              onChange={(value) =>
                requestNavigation(() => onSectionChange(value))
              }
            />
            <div
              className="min-w-0 max-w-[880px]"
              key={restaurant.id + ":" + section}
            >
              <RestaurantSectionContent
                restaurant={restaurant}
                section={section}
                allowed={access(section)}
                canManage={canManageDeliveryAssignment}
                canManageEdgeDevices={canManageEdgeDevices}
                canManageWarehouses={canManageWarehouses}
                canManageLegalEntities={canManageLegalEntities}
                canViewLegalEntities={canViewLegalEntities}
                loading={loaded.loading}
                saving={commands.saving}
                catalog={legalEntities}
                onBindingsChanged={legalEntitiesChanged}
                onEdit={() => {
                  setError(null);
                  setEditingMain(true);
                }}
                onArchive={() => setArchiveOpen(true)}
                currencies={currencies}
                entitlements={entitlements}
                devices={loaded.devices}
                deviceChanged={deviceChanged}
                floorVersion={floorVersion}
                sectionVersion={sectionVersion}
                deviceVersion={deviceVersion}
                onFloorChanged={() =>
                  setSectionVersion((version) => version + 1)
                }
                onSectionChanged={() =>
                  setFloorVersion((version) => version + 1)
                }
                onOpenFloorPlan={onOpenFloorPlanInFloor}
                highlightFloorPlanId={highlightFloorPlanId}
              />
            </div>
          </div>
        </>
      ) : (
        <EmptyState
          title={t("restaurants.sections.selectRestaurantTitle")}
          description={t("restaurants.sections.selectRestaurantBody")}
        />
      )}
      {canManageDeliveryAssignment ? (
        <RestaurantEditors
          restaurant={restaurant}
          creating={creating}
          editing={editingMain}
          archiveOpen={archiveOpen}
          saving={commands.saving}
          loading={loaded.loading}
          error={error}
          currencies={currencies}
          catalog={legalEntities}
          onCreate={commands.create}
          createOutcome={commands.createOutcome}
          onReloadCreate={commands.reloadCreate}
          canManageLegalEntities={canManageLegalEntities}
          onSave={commands.save}
          onArchive={commands.archive}
          closeCreate={() => setCreating(false)}
          closeEdit={() => setEditingMain(false)}
          closeArchive={() => setArchiveOpen(false)}
        />
      ) : null}
      <Toast message={toastMessage} />
    </div>
  );
}

// Отзыв organization.manage закрывает полный редактор; LEManage оставляет только binding surface.
function useManagementEditorRevoke(
  allowed: boolean,
  setCreate: Dispatch<SetStateAction<boolean>>,
  setEdit: Dispatch<SetStateAction<boolean>>,
  setArchive: Dispatch<SetStateAction<boolean>>,
) {
  useEffect(() => {
    if (allowed) return;
    setCreate(false);
    setEdit(false);
    setArchive(false);
  }, [allowed, setCreate, setEdit, setArchive]);
}

function selectedRestaurant(
  snapshot: Restaurant | null,
  restaurants: Restaurant[],
  id: string,
) {
  return snapshot?.id === id
    ? snapshot
    : (restaurants.find((item) => item.id === id) ?? null);
}

function useRestaurantSnapshot(
  id: string,
  canManageDevices: boolean,
  version: number,
  setError: Dispatch<SetStateAction<unknown>>,
) {
  const [snapshot, setSnapshot] = useState<Restaurant | null>(null);
  const [devices, setDevices] = useState<RestaurantEdgeNode[]>([]);
  const [loading, setLoading] = useState(false);
  const [reloadVersion, setReloadVersion] = useState(0);
  useEffect(() => {
    let current = true;
    setSnapshot(null);
    setDevices([]);
    setError(null);
    if (!id) return;
    setLoading(true);
    void getRestaurant(id)
      .then((value) => {
        if (current) setSnapshot(value);
      })
      .catch((cause) => {
        if (current) setError(cause);
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    if (canManageDevices)
      void listRestaurantDevices(id)
        .then((value) => {
          if (current) setDevices(value);
        })
        .catch((cause) => {
          if (current) setError(cause);
        });
    return () => {
      current = false;
    };
  }, [id, canManageDevices, version, reloadVersion, setError]);
  return {
    snapshot,
    setSnapshot,
    devices,
    loading,
    reload: () => setReloadVersion((value) => value + 1),
  };
}

type CommandOptions = {
  restaurant: Restaurant | null;
  canManage: boolean;
  onReload: () => Promise<void | boolean>;
  setError: Dispatch<SetStateAction<unknown>>;
  onSaved: (restaurant: Restaurant) => void;
  onSaveComplete: () => void;
  onCreated: (restaurant: Restaurant) => void;
  onArchived: () => void;
};
function useRestaurantCommands(options: CommandOptions) {
  const [saving, setSaving] = useState(false);
  const creation = useRestaurantCreation(options.onReload, options.onCreated);
  const lock = useSubmitLock();
  const run = async (action: () => Promise<void>) => {
    if (!options.canManage) return;
    return lock(async () => {
      setSaving(true);
      options.setError(null);
      try {
        await action();
      } catch (cause) {
        options.setError(cause);
      } finally {
        setSaving(false);
      }
    });
  };
  const save = async (values: RestaurantFormValues) => {
    if (!options.restaurant) return;
    const restaurant = options.restaurant;
    await run(async () => {
      await updateRestaurant(
        restaurant.id,
        buildUpdateRestaurantPayload(values, restaurant),
      );
      const persisted = await getRestaurant(restaurant.id);
      options.onSaved(persisted);
      await options.onReload();
      options.onSaveComplete();
    });
  };
  const create = (values: RestaurantFormValues) => run(() => creation.create(values));
  const archive = async () => {
    if (!options.restaurant) return;
    await run(async () => {
      await archiveRestaurant(options.restaurant!.id);
      await options.onReload();
      options.onArchived();
    });
  };
  return {
    saving,
    save,
    create,
    archive,
    createOutcome: creation.outcome,
    reloadCreate: () => run(creation.reload),
    resetCreate: () => {
      creation.reset();
      options.setError(null);
    },
  };
}

function RestaurantContext({
  restaurants,
  selectedId,
  canManage,
  onSelect,
  onCreate,
}: {
  restaurants: Restaurant[];
  selectedId: string;
  canManage: boolean;
  onSelect: (id: string) => void;
  onCreate: () => void;
}) {
  const { t } = useI18n();
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="sr-only">{t("restaurants.pageTitle")}</h2>
        {canManage ? (
          <Button icon={Plus} onClick={onCreate}>
            {t("restaurants.addButton")}
          </Button>
        ) : null}
      </div>
      <div
        className="flex max-w-full gap-2 overflow-x-auto pb-1"
        role="group"
        aria-label={t("restaurantWorkspace.restaurant")}
      >
        {restaurants
          .filter((item) => item.status !== "archived")
          .map((item) => (
            <button
              key={item.id}
              type="button"
              className={
                "shrink-0 rounded border px-3 py-1 text-xs " +
                (item.id === selectedId
                  ? "border-pos-accent bg-pos-accent-soft text-pos-accent"
                  : "border-pos-border bg-pos-surface text-pos-text-secondary")
              }
              aria-pressed={item.id === selectedId}
              onClick={() => onSelect(item.id)}
            >
              {item.name}
              <span className="ml-2 font-mono text-pos-text-muted">
                {item.currency}
              </span>
            </button>
          ))}
      </div>
    </>
  );
}
function RestaurantHeading({
  restaurant,
  devices,
  canManageDevices,
}: {
  restaurant: Restaurant;
  devices: RestaurantEdgeNode[];
  canManageDevices: boolean;
}) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-pos-border pb-4">
      <div>
        <h2 className="text-xl font-semibold text-pos-text-primary">
          {restaurant.name}
        </h2>
        <p className="mt-1 text-xs text-pos-text-secondary">
          {restaurant.currency} · {restaurant.timezone} ·{" "}
          {restaurant.business_day_boundary_local_time}
        </p>
      </div>
      <div className="flex gap-3 text-xs text-pos-text-secondary">
        <span>{t("restaurants.status." + restaurant.status)}</span>
        {canManageDevices ? (
          <span>
            {t("restaurantWorkspace.connected")}:{" "}
            <b className="tabular-nums">
              {devices.filter((item) => item.status === "assigned").length}
            </b>
          </span>
        ) : null}
      </div>
    </div>
  );
}
function RestaurantSettingsNavigation({
  sections,
  section,
  onChange,
}: {
  sections: RestaurantSettingsSection[];
  section: RestaurantSettingsSection;
  onChange: (value: RestaurantSettingsSection) => void;
}) {
  const { t } = useI18n();
  if (!sections.length) return null;
  return (
    <nav
      className="restaurant-settings-nav"
      aria-label={t("restaurantWorkspace.sectionsLabel")}
    >
      {sections.map((value) => {
        const Icon = sectionIcons[value];
        return (
          <button
            type="button"
            key={value}
            aria-current={value === section ? "page" : undefined}
            className={value === section ? "is-selected" : ""}
            onClick={() => onChange(value)}
          >
            <Icon size={16} aria-hidden="true" />
            <span>{t("restaurantWorkspace.sections." + value)}</span>
          </button>
        );
      })}
    </nav>
  );
}

type Catalog = ReturnType<
  typeof useFinanceData<Awaited<ReturnType<typeof financeApi.entities>>>
>;
type ContentProps = {
  restaurant: Restaurant;
  section: RestaurantSettingsSection;
  allowed: boolean;
  canManage: boolean;
  canManageEdgeDevices: boolean;
  canManageWarehouses: boolean;
  canManageLegalEntities: boolean;
  canViewLegalEntities: boolean;
  loading: boolean;
  saving: boolean;
  catalog: Catalog;
  onBindingsChanged: (
    bindings: z.infer<typeof restaurantLegalEntitiesSchema>,
  ) => void;
  onEdit: () => void;
  onArchive: () => void;
  currencies: Currency[];
  entitlements: Record<string, boolean>;
  devices: RestaurantEdgeNode[];
  deviceChanged: () => void;
  floorVersion: number;
  sectionVersion: number;
  deviceVersion: number;
  onFloorChanged: () => void;
  onSectionChanged: () => void;
  onOpenFloorPlan: (id: string) => void;
  highlightFloorPlanId: string;
};
function RestaurantSectionContent(props: ContentProps) {
  const { t } = useI18n();
  if (!props.allowed)
    return (
      <EmptyState
        title={t("workspace.noAccess")}
        description={t("workspace.noAccessBody")}
      />
    );
  if (props.section === "main") return <RestaurantMainSettings {...props} />;
  if (["floor", "kitchen", "pos"].includes(props.section))
    return <RestaurantOperationalSection {...props} />;
  return <RestaurantServiceSection {...props} />;
}
function RestaurantMainSettings(props: ContentProps) {
  const { t } = useI18n();
  const restaurant = props.restaurant;
  return (
    <div className="space-y-8">
      <section className="ring-section space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3>{t("restaurantWorkspace.sections.main")}</h3>
          {props.canManage ? (
            <Button
              disabled={props.saving || props.loading}
              onClick={props.onEdit}
            >
              {t("ux.editRestaurant")}
            </Button>
          ) : null}
        </div>
        <dl className="ui-detail-list">
          <dt>{t("restaurants.form.name")}</dt>
          <dd>{restaurant.name}</dd>
          <dt>{t("restaurants.form.timezone")}</dt>
          <dd>{restaurant.timezone}</dd>
          <dt>{t("restaurants.form.currency")}</dt>
          <dd>{restaurant.currency}</dd>
          <dt>{t("restaurants.form.businessDayBoundary")}</dt>
          <dd>{restaurant.business_day_boundary_local_time}</dd>
        </dl>
      </section>
      <RestaurantLegalEntitySettings
        restaurant={restaurant}
        catalog={props.catalog}
        canManage={props.canManageLegalEntities}
        canView={props.canViewLegalEntities}
        onChanged={props.onBindingsChanged}
      />
      {props.canManage ? (
        <section className="ring-section">
          <h3>{t("restaurantWorkspace.archive")}</h3>
          <Button
            variant="destructive"
            icon={Archive}
            disabled={props.saving}
            onClick={props.onArchive}
          >
            {t("restaurants.actions.archive")}
          </Button>
        </section>
      ) : null}
    </div>
  );
}
function RestaurantOperationalSection(props: ContentProps) {
  const id = props.restaurant.id;
  if (props.section === "floor")
    return (
      <>
        <FloorPage
          restaurantId={id}
          highlightFloorPlanId={props.highlightFloorPlanId}
          refreshVersion={props.floorVersion}
          onChanged={props.onFloorChanged}
        />
        <OperationalUnitsPanel
          restaurantId={id}
          entitlements={props.entitlements}
          modes={["hall_section"]}
          includeSalesPoints={false}
          refreshVersion={props.sectionVersion}
          onChanged={props.onSectionChanged}
          onOpenFloorPlan={props.onOpenFloorPlan}
        />
      </>
    );
  if (props.section === "kitchen")
    return (
      <>
        <OperationalUnitsPanel
          restaurantId={id}
          entitlements={props.entitlements}
          modes={["kitchen_workshop"]}
          includeSalesPoints={false}
          canManageWarehouses={props.canManageWarehouses}
          onOpenFloorPlan={props.onOpenFloorPlan}
        />
        <RestaurantWarehouses
          restaurantId={id}
          canManage={props.canManageWarehouses}
        />
      </>
    );
  return (
    <>
      <RestaurantPOSBehaviorSettings
        restaurantId={id}
        canManage={props.canManage}
        canKitchen={Boolean(props.entitlements["kitchen-mode"])}
      />
      {props.canManage ? (
        <OperationalUnitsPanel
          restaurantId={id}
          entitlements={props.entitlements}
          modes={["entrance"]}
          edgeDevicesVersion={props.deviceVersion}
          onOpenFloorPlan={props.onOpenFloorPlan}
        />
      ) : null}
    </>
  );
}
function RestaurantServiceSection(props: ContentProps) {
  const id = props.restaurant.id;
  switch (props.section) {
    case "payment":
      return (
        <RestaurantPaymentSettings
          restaurantId={id}
          canGuests={Boolean(props.entitlements.guests)}
        />
      );
    case "pricing":
      return (
        <RestaurantPricingSettings
          restaurantId={id}
          currency={props.restaurant.currency}
          currencies={props.currencies}
        />
      );
    case "print":
      return <RestaurantPrintSettings restaurantId={id} entitlements={props.entitlements} />;
    default:
      return null;
  }
}

type EditorsProps = {
  restaurant: Restaurant | null;
  creating: boolean;
  editing: boolean;
  archiveOpen: boolean;
  saving: boolean;
  loading: boolean;
  error: unknown;
  currencies: Currency[];
  catalog: Catalog;
  onCreate: (value: RestaurantFormValues) => Promise<unknown>;
  createOutcome: CreateOutcome;
  onReloadCreate: () => Promise<unknown>;
  canManageLegalEntities: boolean;
  onSave: (value: RestaurantFormValues) => Promise<void>;
  onArchive: () => Promise<void>;
  closeCreate: () => void;
  closeEdit: () => void;
  closeArchive: () => void;
};
function RestaurantEditors(props: EditorsProps) {
  const { t } = useI18n();
  const { requestNavigation } = useNavigationGuard();
  const catalog = restaurantFormCatalog(props.catalog);
  return (
    <>
      <RestaurantCreateEditor {...props} />
      <Modal
        width="lg"
        open={props.editing}
        onClose={() => {
          if (!props.saving) requestNavigation(props.closeEdit);
        }}
        title={t("ux.editRestaurant")}
        closeLabel={t("restaurants.form.cancel")}
      >
        {props.error ? <SafeErrorBanner error={props.error} /> : null}
        {props.editing && props.restaurant ? (
          <RestaurantForm
            mode="edit"
            canManageLegalEntities={props.canManageLegalEntities}
            initial={props.restaurant}
            disabled={props.saving || props.loading}
            currencies={props.currencies}
            onSubmit={props.onSave}
            onCancel={props.closeEdit}
            currencyLocked
            {...catalog}
          />
        ) : null}
      </Modal>
      <ConfirmDialog
        open={props.archiveOpen}
        disabled={props.saving}
        onCancel={props.closeArchive}
        onConfirm={() => void props.onArchive()}
        title={t("restaurants.actions.archive")}
        description={t("restaurantWorkspace.archiveConfirm")}
        confirmLabel={t("restaurants.actions.archive")}
        cancelLabel={t("restaurants.form.cancel")}
        tone="danger"
      />
    </>
  );
}

function RestaurantCreateFeedback({ outcome, saving, onReload }: {
  outcome: CreateOutcome;
  saving: boolean;
  onReload: () => Promise<unknown>;
}) {
  const { t } = useI18n();
  if (outcome === 'idle') return null;
  return <div role="status" className="space-y-2">
    <p>{t('restaurants.createOutcome.' + outcome)}</p>
    {outcome === 'accepted' || outcome === 'unknown' ? (
      <Button onClick={() => void onReload()} disabled={saving}>{t('restaurants.createOutcome.reload')}</Button>
    ) : null}
  </div>;
}

function restaurantFormCatalog(catalog: Catalog) {
  return {
    legalEntities: catalog.data ?? [],
    legalEntitiesLoading: catalog.loading,
    legalEntitiesError: catalog.error,
    onReloadLegalEntities: catalog.reload,
  };
}

function RestaurantCreateEditor(props: EditorsProps) {
  const { t } = useI18n();
  const { requestNavigation } = useNavigationGuard();
  const catalog = restaurantFormCatalog(props.catalog);
  return (
      <Modal
        width="lg"
        open={props.creating}
        onClose={() => {
          if (!props.saving) requestNavigation(props.closeCreate);
        }}
        title={t("restaurants.addButton")}
        closeLabel={t("restaurants.form.cancel")}
      >
        <RestaurantCreateFeedback outcome={props.createOutcome} saving={props.saving} onReload={props.onReloadCreate} />
        {props.error ? <SafeErrorBanner error={props.error} /> : null}
        <RestaurantForm
          mode="create"
          disabled={props.saving || props.createOutcome === "accepted" || props.createOutcome === "unknown"}
          canManageLegalEntities={props.canManageLegalEntities}
          currencies={props.currencies}
          onSubmit={async (value) => {
            await props.onCreate(value);
          }}
          onCancel={props.closeCreate}
          {...catalog}
        />
      </Modal>
  );
}

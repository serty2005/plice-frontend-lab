import { useState } from "react";
import { z } from "zod";
import { useI18n } from "../../shared/i18n/I18nProvider";
import {
  useDraftGuard,
  useNavigationGuard,
} from "../../shared/navigation/DraftGuard";
import Button from "../../shared/ui/Button";
import DataTable from "../../shared/ui/DataTable";
import Field, { fieldControlClass } from "../../shared/ui/Field";
import Modal from "../../shared/ui/Modal";
import ConfirmDialog from "../../shared/ui/ConfirmDialog";
import LoadingSkeleton from "../../shared/ui/LoadingSkeleton";
import SafeErrorBanner from "../../shared/ui/SafeErrorBanner";
import type { Restaurant } from "../organization";
import type { Currency } from "../reference";
import {
  financeApi,
  legalEntitySchema,
  categorySchema,
  type LegalEntity,
  type ExpenseCategory,
} from "./api";
import { useFinanceCommand } from "./useFinanceCommand";
import { useFinanceData } from "./useFinanceData";
import { isActiveRestaurantLink } from "./scope";

type Kind = "legal-entities" | "expense-categories";
type Resource = LegalEntity | ExpenseCategory;
type Props = {
  kind: Kind;
  canManage: boolean;
  restaurants: Restaurant[];
  currencies: Currency[];
};
const schemas = {
  "legal-entities": legalEntitySchema,
  "expense-categories": categorySchema,
};
const titles = {
  "legal-entities": "legalEntities",
  "expense-categories": "categories",
};

/** ЮЛ и финансовые справочники используют раздельные права; context проверяет backend. */
export default function FinanceDirectory(props: Props) {
  const [editing, setEditing] = useState<Resource | "new" | null>(null);
  const { requestNavigation } = useNavigationGuard();
  const result = useFinanceData<Resource[]>(props.kind, true, (signal) =>
    loadDirectory(props.kind, signal),
  );
  const saved = (resource: Resource) => {
    result.reload();
    setEditing(props.kind === "legal-entities" ? resource : null);
  };
  return (
    <section className="space-y-4 min-w-0">
      <DirectoryHeader
        kind={props.kind}
        canCreate={props.canManage}
        onCreate={() => setEditing("new")}
      />
      <DirectoryResults kind={props.kind} result={result} onEdit={setEditing} />
      <DirectoryDialog
        {...props}
        editing={editing}
        onClose={() => requestNavigation(() => setEditing(null))}
        onSaved={saved}
      />
    </section>
  );
}

function loadDirectory(kind: Kind, signal?: AbortSignal): Promise<Resource[]> {
  switch (kind) {
    case "legal-entities":
      return financeApi.entities(undefined, signal);
    case "expense-categories":
      return financeApi.categories(signal);
  }
}
function DirectoryHeader({
  kind,
  canCreate,
  onCreate,
}: {
  kind: Kind;
  canCreate: boolean;
  onCreate: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="ui-toolbar justify-between">
      <h2>{t("finance." + titles[kind])}</h2>
      {canCreate ? (
        <Button onClick={onCreate}>{t("finance.create")}</Button>
      ) : null}
    </div>
  );
}
function DirectoryResults({
  kind,
  result,
  onEdit,
}: {
  kind: Kind;
  result: ReturnType<typeof useFinanceData<Resource[]>>;
  onEdit: (resource: Resource) => void;
}) {
  const { t } = useI18n();
  if (result.loading) return <LoadingSkeleton cards={2} />;
  if (result.error)
    return (
      <>
        <SafeErrorBanner error={result.error} />
        <Button onClick={result.reload}>{t("finance.refresh")}</Button>
      </>
    );
  return (
    <DirectoryTable kind={kind} rows={result.data ?? []} onEdit={onEdit} />
  );
}
function DirectoryTable({
  kind,
  rows,
  onEdit,
}: {
  kind: Kind;
  rows: Resource[];
  onEdit: (resource: Resource) => void;
}) {
  const { t } = useI18n();
  const heading =
    kind === "legal-entities"
      ? "address"
      : kind === "expense-categories"
        ? "group"
        : "currency";
  return (
    <DataTable<Resource>
      rows={rows}
      rowKey={(row) => row.id}
      emptyLabel={t("finance.empty")}
      columns={[
        {
          key: "name",
          header: t("finance.name"),
          render: (row) => (
            <button className="ui-link text-left" onClick={() => onEdit(row)}>
              {resourceName(row)}
            </button>
          ),
        },
        {
          key: "details",
          header: t("finance." + heading),
          render: (row) => resourceDetails(row, t),
        },
        {
          key: "status",
          header: t("finance.status"),
          render: (row) =>
            t(row.active ? "finance.active" : "finance.archived"),
        },
      ]}
    />
  );
}
function resourceName(resource: Resource) {
  if ("display_name" in resource)
    return resource.display_name || resource.legal_name;
  return resource.name;
}
function resourceDetails(resource: Resource, t: (key: string) => string) {
  if ("address" in resource) return resource.address;
  return t("finance.groups." + resource.group);
}

type DialogProps = Props & {
  editing: Resource | "new" | null;
  onClose: () => void;
  onSaved: (resource: Resource) => void;
};
function DirectoryDialog({ editing, ...props }: DialogProps) {
  if (!editing) return null;
  const resource = editing === "new" ? null : editing;
  return (
    <DirectoryEditor
      {...props}
      key={resource ? resource.id + ":" + resource.revision : "new"}
      resource={resource}
    />
  );
}
type EditorProps = Props & {
  resource: Resource | null;
  onClose: () => void;
  onSaved: (resource: Resource) => void;
};
function directoryDraft(resource: Resource | null): Record<string, string> {
  if (resource) {
    const values: Record<string, string> = {};
    for (const [key, value] of Object.entries(resource))
      if (typeof value === "string") values[key] = value;
    return values;
  }
  return {
    group: "operating",
  };
}
function asEntity(resource: Resource | null) {
  return resource && "restaurant_links" in resource ? resource : null;
}
function directoryPayload(
  kind: Kind,
  resource: Resource | null,
  draft: Record<string, string>,
  active: boolean,
) {
  const keys =
    kind === "legal-entities"
      ? [
          "legal_name",
          "display_name",
          "email",
          "address",
          "phone",
          "tax_identifier_value",
        ]
      : ["name", "group"];
  const body: Record<string, unknown> = Object.fromEntries(
    keys.map((key) => [key, draft[key] ?? ""]),
  );
  body.active = active;
  if (resource) {
    body.expected_revision = resource.revision;
  }
  return body;
}
function DirectoryEditor(props: EditorProps) {
  const { t } = useI18n();
  const initial = directoryDraft(props.resource);
  const [draft, setDraft] = useState(initial);
  const [baseline, setBaseline] = useState(JSON.stringify(initial));
  const dirty = JSON.stringify(draft) !== baseline;
  const markSaved = useDraftGuard(dirty);
  const mutation = useFinanceCommand(
    props.kind + ":" + (props.resource?.id ?? "new"),
  );
  const update = (name: string, value: string) =>
    setDraft((current) => ({ ...current, [name]: value }));
  const save = async (active: boolean) => {
    const saved = await saveDirectory(props, draft, active, mutation);
    if (saved) {
      setBaseline(JSON.stringify(draft));
      markSaved();
      props.onSaved(saved);
    }
  };
  const close = () => {
    if (!mutation.pending) props.onClose();
  };
  return (
    <Modal
      open
      title={t("finance." + titles[props.kind])}
      closeLabel={t("common.cancel")}
      onClose={close}
      width="lg"
      footer={
        <DirectoryFooter
          canManage={props.canManage}
          resource={props.resource}
          pending={mutation.pending}
          onArchive={() => void save(false)}
          onClose={close}
        />
      }
    >
      {mutation.error ? <SafeErrorBanner error={mutation.error} /> : null}
      <form
        id="finance-directory-form"
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          void save(currentActive(props.resource));
        }}
      >
        <DirectoryFields
          kind={props.kind}
          fields={{
            draft,
            update,
            disabled: !props.canManage || mutation.pending,
          }}
          resource={props.resource}
        />
      </form>
      <EntityLinks
        entity={asEntity(props.resource)}
        restaurants={props.restaurants}
        canManage={props.canManage}
        dirty={dirty}
        mutation={mutation}
        onSaved={props.onSaved}
      />
    </Modal>
  );
}
async function saveDirectory(
  props: EditorProps,
  draft: Record<string, string>,
  active: boolean,
  mutation: ReturnType<typeof useFinanceCommand>,
) {
  // Отзыв manage закрывает подтверждение и блокирует уже поставленный в очередь submit.
  if (!props.canManage) return null;
  return mutation.run(
    directoryPath(props.kind, props.resource),
    props.resource ? "PATCH" : "POST",
    directoryPayload(props.kind, props.resource, draft, active),
    schemas[props.kind] as z.ZodType<Resource>,
  );
}

function currentActive(resource: Resource | null) {
  return resource?.active ?? true;
}
function directoryPath(kind: Kind, resource: Resource | null) {
  return kind + (resource ? "/" + encodeURIComponent(resource.id) : "");
}
function DirectoryFooter({
  canManage,
  resource,
  pending,
  onArchive,
  onClose,
}: {
  canManage: boolean;
  resource: Resource | null;
  pending: boolean;
  onArchive: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap gap-2 justify-end">
      {canManage && resource?.active ? (
        <DirectoryArchiveAction pending={pending} onArchive={onArchive} />
      ) : null}
      <Button onClick={onClose} disabled={pending}>
        {t("common.cancel")}
      </Button>
      {canManage ? (
        <Button
          variant="primary"
          type="submit"
          form="finance-directory-form"
          disabled={pending}
        >
          {t("finance.save")}
        </Button>
      ) : null}
    </div>
  );
}

function DirectoryArchiveAction({
  pending,
  onArchive,
}: {
  pending: boolean;
  onArchive: () => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  // Control принадлежит manage surface: revoke размонтирует его вместе с подтверждением.
  return (
    <>
      <Button
        variant="destructive"
        onClick={() => setOpen(true)}
        disabled={pending}
      >
        {t("finance.archive")}
      </Button>
      <ConfirmDialog
        open={open}
        title={t("finance.archive")}
        description={t("finance.archiveBody")}
        confirmLabel={t("finance.archive")}
        cancelLabel={t("common.cancel")}
        disabled={pending}
        onCancel={() => setOpen(false)}
        onConfirm={onArchive}
      />
    </>
  );
}

type Fields = {
  draft: Record<string, string>;
  update: (name: string, value: string) => void;
  disabled: boolean;
};
function textField(
  fields: Fields,
  name: string,
  label: string,
  required = false,
  type = "text",
  disabled = false,
) {
  return (
    <DirectoryTextField
      key={name}
      {...fields}
      name={name}
      label={label}
      required={required}
      type={type}
      readOnly={disabled}
    />
  );
}
function DirectoryTextField({
  draft,
  update,
  disabled,
  name,
  label,
  required,
  type,
  readOnly,
}: {
  name: string;
  label: string;
  required: boolean;
  type: string;
  readOnly: boolean;
} & Fields) {
  const { t } = useI18n();
  return (
    <Field label={t("finance." + label)} htmlFor={"finance-" + name}>
      <input
        id={"finance-" + name}
        className={fieldControlClass()}
        type={type}
        value={draft[name] ?? ""}
        onChange={(event) => update(name, event.target.value)}
        required={required}
        disabled={disabled || readOnly}
        maxLength={name === "address" ? 1000 : 320}
      />
    </Field>
  );
}
function DirectorySelect({
  draft,
  update,
  disabled,
  name,
  label,
  options,
  readOnly = false,
}: Fields & {
  name: string;
  label: string;
  options: { value: string; label: string }[];
  readOnly?: boolean;
}) {
  const { t } = useI18n();
  return (
    <Field label={t("finance." + label)} htmlFor={"finance-" + name}>
      <select
        id={"finance-" + name}
        className={fieldControlClass()}
        value={draft[name] ?? ""}
        onChange={(event) => update(name, event.target.value)}
        disabled={disabled || readOnly}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}
function DirectoryFields({
  kind,
  fields,
  resource,
}: {
  kind: Kind;
  fields: Fields;
  resource: Resource | null;
}) {
  return kind === "legal-entities" ? (
    <>
      <LegalEntityFields {...fields} />
      <LegalEntityCurrency resource={resource} />
    </>
  ) : (
    <CategoryFields {...fields} />
  );
}
function LegalEntityCurrency({ resource }: { resource: Resource | null }) {
  const { t } = useI18n();
  if (
    !resource ||
    !("legal_name" in resource) ||
    !resource.binding_currency_code
  )
    return null;
  return (
    <Field label={t("finance.currency")} htmlFor="finance-entity-currency">
      <output
        id="finance-entity-currency"
        className="block py-2 font-mono text-sm"
      >
        {resource.binding_currency_code}
      </output>
    </Field>
  );
}
function LegalEntityFields(fields: Fields) {
  const { t } = useI18n();
  return (
    <>
      {textField(fields, "display_name", "name", true)}
      {textField(fields, "legal_name", "legalName", true)}
      {textField(fields, "address", "address", true)}
      {textField(fields, "email", "email", false, "email")}
      {textField(fields, "phone", "phone", false, "tel")}
      {textField(fields, "tax_identifier_value", "taxValue")}
    </>
  );
}
function CategoryFields(fields: Fields) {
  const { t } = useI18n();
  return (
    <>
      {textField(fields, "name", "name", true)}
      <DirectorySelect
        {...fields}
        name="group"
        label="group"
        options={[
          "operating",
          "depreciation",
          "interest",
          "income_tax",
          "other",
        ].map((value) => ({ value, label: t("finance.groups." + value) }))}
      />
    </>
  );
}

type LinkProps = {
  entity: LegalEntity | null;
  restaurants: Restaurant[];
  canManage: boolean;
  dirty: boolean;
  mutation: ReturnType<typeof useFinanceCommand>;
  onSaved: (resource: Resource) => void;
};
function EntityLinks(props: LinkProps) {
  if (!props.entity) return null;
  return <EntityLinkEditor {...props} entity={props.entity} />;
}
function EntityLinkEditor({
  entity,
  restaurants,
  canManage,
  dirty,
  mutation,
  onSaved,
}: Omit<LinkProps, "entity"> & { entity: LegalEntity }) {
  const { t } = useI18n();
  const [reloadError, setReloadError] = useState<unknown>(null);
  const refresh = () => reloadEntity(entity.id, onSaved).catch(setReloadError);
  const blocked = dirty || mutation.pending || Boolean(reloadError);
  const command = async (path: string, body: Record<string, unknown>) => {
    const saved = await mutation.run(path, "POST", body, z.unknown());
    if (saved !== null) await refresh();
  };
  return (
    <section className="mt-6 space-y-3 border-t border-pos-border pt-4">
      <h3>{t("finance.restaurants")}</h3>
      <LinkReadError error={reloadError} onRetry={() => void refresh()} />
      {entity.restaurant_links.map((link) => (
        <EntityLinkRow
          key={link.id}
          link={link}
          name={restaurantName(restaurants, link.restaurant_id)}
          canClose={
            canManage &&
            !blocked &&
            link.binding_revision !== undefined &&
            restaurants.some(
              (restaurant) => restaurant.id === link.restaurant_id,
            )
          }
          onClose={() =>
            void command(
              `legal-entities/${entity.id}/restaurant-links/${link.id}/unlink`,
              { expected_revision: link.binding_revision },
            )
          }
        />
      ))}
    </section>
  );
}
async function reloadEntity(id: string, onSaved: (resource: Resource) => void) {
  onSaved(await financeApi.entity(id));
}
function restaurantName(restaurants: Restaurant[], id: string) {
  return restaurants.find((restaurant) => restaurant.id === id)?.name ?? id;
}
function EntityLinkRow({
  link,
  name,
  canClose,
  onClose,
}: {
  link: LegalEntity["restaurant_links"][number];
  name: string;
  canClose: boolean;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const active = isActiveRestaurantLink(link);
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <span>{name}</span>
      {!active ? (
        <span className="text-pos-text-muted">
          {t(link.unlinked_at ? "finance.unlinked" : "finance.linkInactive")}
        </span>
      ) : null}
      {active && canClose ? (
        <Button onClick={onClose}>{t("finance.linkClose")}</Button>
      ) : null}
    </div>
  );
}
function LinkReadError({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry: () => void;
}) {
  const { t } = useI18n();
  if (!error) return null;
  return (
    <>
      <SafeErrorBanner error={error} />
      <Button onClick={onRetry}>{t("finance.refresh")}</Button>
    </>
  );
}

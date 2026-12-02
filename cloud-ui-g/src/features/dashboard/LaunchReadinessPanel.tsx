import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, CircleDashed } from 'lucide-react';
import { getDistributionState } from '../exchange';
import { listCatalogItems } from '../catalog';
import { listEmployees, listRoles } from '../staff';
import { listFloorPlans, listTables } from '../topology';
import { listMenuItems } from '../menu';
import { effectiveRestaurantModifiers, listModifierAssignments, listModifierBindings, listModifierGroups, listModifierOptionPrices, listModifierOptions } from '../modifier';
import { listPricingPolicies } from '../pricing';
import { listRestaurantDevices } from '../terminal';
import { useI18n } from '../../shared/i18n/I18nProvider';
import LoadingSkeleton from '../../shared/ui/LoadingSkeleton';
import Badge from '../../shared/ui/Badge';
import SafeErrorBanner from '../../shared/ui/SafeErrorBanner';
import type { CloudRouteId } from '../../app/routes';

export type CanNavigate = (route: CloudRouteId, section?: string, restaurantId?: string) => boolean;
type LaunchReadinessPanelProps = {
  restaurantId: string;
  allowedCapabilities: readonly string[] | null;
  canNavigate: CanNavigate;
  onNavigate?: (routeId: CloudRouteId, section?: string, tab?: string) => void;
};

// Каждый пункт чеклиста ведёт в разрешённый раздел настроек.
type ReadinessTarget = { route: CloudRouteId; section?: string; tab?: string };

const readinessTargets: Partial<Record<string, ReadinessTarget>> = {
  rolesEmployees: { route: 'staff-permissions' },
  floorPlansTables: { route: 'restaurants', section: 'floor' },
  catalogItems: { route: 'catalog' },
  menuItems: { route: 'catalog' },
  modifiers: { route: 'catalog', tab: 'modifiers' },
  pricing: { route: 'pricing-taxes' },
  edgeAssigned: { route: 'restaurants', section: 'pos' },
  publicationExists: { route: 'restaurants', section: 'sync' },
};

export default function LaunchReadinessPanel({ restaurantId, allowedCapabilities, canNavigate, onNavigate }: LaunchReadinessPanelProps) {
  const { t } = useI18n();
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);
  const [checks, setChecks] = useState<Record<string, boolean | null>>({});
  const tableModeEnabled = allowedCapabilities?.includes('table-mode') === true;
  const canRoles = canNavigate('staff-permissions', undefined, restaurantId || undefined);
  const canCatalog = canNavigate('catalog', undefined, restaurantId || undefined);
  const canFloor = Boolean(restaurantId) && canNavigate('restaurants', 'floor', restaurantId);
  const canMenu = Boolean(restaurantId) && canCatalog;
  const canModifiers = canMenu && tableModeEnabled;
  const canPricing = Boolean(restaurantId) && tableModeEnabled && canNavigate('pricing-taxes', undefined, restaurantId);
  const canDevices = Boolean(restaurantId) && canNavigate('restaurants', 'pos', restaurantId);
  const canPublication = Boolean(restaurantId) && canNavigate('restaurants', 'sync', restaurantId);

  useEffect(() => {
    if (!restaurantId) {
      setChecks({});
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    const floorPlansPromise = canFloor ? listFloorPlans(restaurantId) : Promise.resolve([]);
    const tablesPromise = canFloor ? listTables(restaurantId) : Promise.resolve([]);
    const modifierGroupsPromise = canModifiers ? listModifierGroups() : Promise.resolve([]);
    const modifierOptionsPromise = canModifiers ? listModifierOptions() : Promise.resolve([]);
    const modifierBindingsPromise = canModifiers ? listModifierBindings(restaurantId) : Promise.resolve([]);
    const modifierAssignmentsPromise = canModifiers ? listModifierAssignments(restaurantId) : Promise.resolve([]);
    const modifierPricesPromise = canModifiers ? listModifierOptionPrices(restaurantId) : Promise.resolve([]);
    const publicationPromise = canPublication ? getDistributionState(restaurantId).catch(() => null) : Promise.resolve(null);
    const devicesPromise = canDevices ? listRestaurantDevices(restaurantId).catch(() => null) : Promise.resolve(null);
    const rolesPromise = canRoles ? listRoles().catch(() => null) : Promise.resolve(null);
    const employeesPromise = canRoles ? listEmployees().catch(() => null) : Promise.resolve(null);
    Promise.all([
      rolesPromise,
      employeesPromise,
      floorPlansPromise,
      tablesPromise,
      canCatalog ? listCatalogItems() : Promise.resolve([]),
      canMenu ? listMenuItems(restaurantId) : Promise.resolve([]),
      modifierGroupsPromise,
      modifierOptionsPromise,
      modifierBindingsPromise,
      modifierAssignmentsPromise,
      modifierPricesPromise,
      canPricing ? listPricingPolicies(restaurantId) : Promise.resolve([]),
      devicesPromise,
      publicationPromise,
    ])
      .then(([roles, employees, floorPlans, tables, catalogItems, menuItems, modifierGroups, modifierOptions, modifierBindings, modifierAssignments, modifierPrices, pricing, devices, publication]) => {
        if (cancelled) return;
        const edgeAssigned = devices?.some((device) => device.restaurant_id === restaurantId && device.status === 'assigned') ?? null;
        const eligibleEmployees = employees?.filter((employee) => employee.all_restaurants || employee.restaurant_ids.includes(restaurantId)) ?? [];
        const eligibleRoleIds = new Set(eligibleEmployees.map((employee) => employee.role_id));
        const effectiveModifiers = effectiveRestaurantModifiers(restaurantId, modifierGroups, modifierOptions, modifierAssignments, modifierPrices);
        const availableGroupIds = new Set(effectiveModifiers.options.map(option => option.modifier_group_id));
        setChecks({
          rolesEmployees: roles && employees ? eligibleEmployees.length > 0 && roles.some((role) => role.active && eligibleRoleIds.has(role.id)) : null,
          floorPlansTables: canFloor && floorPlans.length > 0 && tables.length > 0,
          catalogItems: catalogItems.length > 0,
          menuItems: menuItems.length > 0,
          modifiers: tableModeEnabled && modifierBindings.some(binding => binding.restaurant_id === restaurantId && binding.status === 'published' && availableGroupIds.has(binding.modifier_group_id)),
          pricing: tableModeEnabled && pricing.length > 0,
          edgeAssigned,
          publicationExists: publication ? true : null,
        });
      })
      .catch((nextError) => {
        if (!cancelled) setError(nextError);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [restaurantId, tableModeEnabled, canRoles, canFloor, canCatalog, canMenu, canModifiers, canPricing, canDevices, canPublication]);

  const items = useMemo(() => [
    { key: 'restaurantSelected', label: t('dashboard.readiness.restaurantSelected'), ready: Boolean(restaurantId) },
    ...(canRoles ? [{ key: 'rolesEmployees', label: t('dashboard.readiness.rolesEmployees'), ready: checks.rolesEmployees ?? null }] : []),
    ...(canFloor ? [{ key: 'floorPlansTables', label: t('dashboard.readiness.floorPlansTables'), ready: checks.floorPlansTables ?? null }] : []),
    ...(canCatalog ? [{ key: 'catalogItems', label: t('dashboard.readiness.catalogItems'), ready: checks.catalogItems ?? null }] : []),
    ...(canMenu ? [{ key: 'menuItems', label: t('dashboard.readiness.menuItems'), ready: checks.menuItems ?? null }] : []),
    ...(canModifiers ? [{ key: 'modifiers', label: t('dashboard.readiness.modifiers'), ready: checks.modifiers ?? null }] : []),
    ...(canPricing ? [{ key: 'pricing', label: t('dashboard.readiness.pricing'), ready: checks.pricing ?? null }] : []),
    ...(canDevices ? [{ key: 'edgeAssigned', label: t('dashboard.readiness.edgeAssigned'), ready: checks.edgeAssigned ?? null }] : []),
    ...(canPublication ? [{ key: 'publicationExists', label: t('dashboard.readiness.publicationExists'), ready: checks.publicationExists ?? null }] : []),
  ], [checks, restaurantId, canRoles, canFloor, canCatalog, canMenu, canModifiers, canPricing, canDevices, canPublication, t]);
  const readyCount = items.filter(item => item.ready).length;

  return <section className="ui-section">
    <div className="ui-section-heading"><h2>{t('dashboard.readinessTitle')}</h2><Badge>{readyCount}/{items.length}</Badge></div>
    {error ? <SafeErrorBanner error={error} /> : null}
    {loading ? <LoadingSkeleton cards={3} /> : <div className="overflow-x-auto"><table className="ui-table w-full min-w-[400px]"><tbody>
      {items.map(item => {
        const target = readinessTargets[item.key];
        return <tr key={item.key}>
          <td><span className="inline-flex items-center gap-2">{item.ready ? <CheckCircle2 className="h-4 w-4 text-pos-success" /> : <CircleDashed className="h-4 w-4 text-pos-text-muted" />}{target && onNavigate ? <button type="button" className="ui-link text-left" onClick={() => target.section || target.tab ? onNavigate(target.route, target.section, target.tab) : onNavigate(target.route)}>{item.label}</button> : item.label}</span></td>
          <td><Badge tone={item.ready === null ? 'neutral' : item.ready ? 'success' : 'warning'}>{item.ready === null ? t('ringOperations.dashboard.unavailable') : item.ready ? t('dashboard.readiness.ready') : t('dashboard.readiness.pending')}</Badge></td>
          <td className="text-right">{target && onNavigate ? <button type="button" className="ui-link" onClick={() => target.section || target.tab ? onNavigate(target.route, target.section, target.tab) : onNavigate(target.route)}>{t('ringOperations.dashboard.open')}</button> : null}</td>
        </tr>;
      })}
    </tbody></table></div>}
  </section>;
}

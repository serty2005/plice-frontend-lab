import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Menu, Search } from 'lucide-react';
import AuthGate from './AuthGate';
import Sidebar from './Sidebar';
import CommandPalette from './CommandPalette';
import { navigationById, navigationForAccess, isRouteAccessible } from './navigation';
import { useWorkspaceNavigation } from './useWorkspaceNavigation';
import type { CloudRouteId, RestaurantSectionId } from './routes';
import { RestaurantCreationProvider } from '../features/restaurants/RestaurantCreationProvider';
import { useRestaurants } from '../features/restaurants/useRestaurants';
import RestaurantSelector from '../features/restaurants/RestaurantSelector';
import RestaurantWorkspace, { canOpenRestaurantSection } from '../features/restaurants/RestaurantWorkspace';
import { FinancePage } from '../features/finance';
import { ReportingScopeContext, type ReportingScope } from '../shared/navigation/ReportingScope';
import DashboardPage from '../features/dashboard/DashboardPage';
import CatalogPage from '../features/catalog/CatalogPage';
import PricingPage from '../features/pricing/PricingPage';
import StaffPage from '../features/staff/StaffPage';
import LicensesPage from '../features/licenses/LicensesPage';
import ReferencesPage from '../features/references/ReferencesPage';
import ReportsPage from '../features/reports/ReportsPage';
import ReceiptTemplatesPage from '../features/receipt-templates/ReceiptTemplatesPage';
import InventoryPage from '../features/inventory/InventoryPage';
import RecipesPage from '../features/inventory/recipes/RecipesPage';
import SuppliersPage from '../features/suppliers/SuppliersPage';
import StopListPage from '../features/stop-list/StopListPage';
import { CapabilityProvider, useCapabilities } from '../features/auth';
import { listCurrencies, type Currency } from '../features/reference';
import { useI18n } from '../shared/i18n/I18nProvider';
import { useUserProfile } from '../shared/profile/UserProfileProvider';
import ProfileMenu from '../shared/profile/ProfileMenu';
import { currencySettingsForCode } from '../shared/utils/format';
import { hasEntitlement } from '../shared/licenseModules';
import { DraftGuardProvider } from '../shared/navigation/DraftGuard';
import { WorkspaceTabsContext } from '../shared/navigation/WorkspaceTabs';
import EmptyState from '../shared/ui/EmptyState';
import Button from '../shared/ui/Button';
import LoadingSkeleton from '../shared/ui/LoadingSkeleton';
import Popover from '../shared/ui/Popover';

/** Единственный Cloud entrypoint: auth и draft guards охватывают весь новый shell. */
export default function CloudManagerApp() { return <DraftGuardProvider><AuthGate><CloudManagerShell /></AuthGate></DraftGuardProvider>; }

function CloudManagerShell(){
 const {identity}=useUserProfile();const navigation=useWorkspaceNavigation();
 return <CapabilityProvider identityKey={identity?.employee_id??null} restaurantId={navigation.location.restaurant}><RestaurantCreationProvider key={identity?.employee_id??'anonymous'}><CloudManagerContent navigation={navigation}/></RestaurantCreationProvider></CapabilityProvider>;
}

function CloudManagerContent({navigation}:{navigation:ReturnType<typeof useWorkspaceNavigation>}){
 const {t}=useI18n();const {identity}=useUserProfile();const {location,navigate}=navigation;const capabilities=useCapabilities();
 const entitlements=useMemo(()=>Object.fromEntries(capabilities.allowed.map(id=>[id,true])),[capabilities.allowed]);
 const {restaurants:loadedRestaurants,status,error,reload}=useRestaurants(hasEntitlement(entitlements,'cloud-subscription'));const [currencies,setCurrencies]=useState<Currency[]>([]);
 const [sidebarOpen,setSidebarOpen]=useState(false);const [paletteOpen,setPaletteOpen]=useState(false);const [notificationsOpen,setNotificationsOpen]=useState(false);const notificationRef=useRef<HTMLButtonElement>(null);const [recipeOwner,setRecipeOwner]=useState('');const [highlightFloorPlanId,setHighlightFloorPlanId]=useState('');
 const reloadCurrencies=async()=>setCurrencies(await listCurrencies(true));
 useEffect(()=>{let active=true;void listCurrencies(true).then((values)=>{if(active)setCurrencies(values);}).catch(()=>{if(active)setCurrencies([]);});return()=>{active=false;};},[]);
 const isSystem=Boolean(identity?.is_system_account);const manage=Boolean(identity?.organization_manage);const canDevices=manage||Boolean(identity?.edge_devices_manage);const canWarehouses=manage||Boolean(identity?.inventory_warehouses_manage);
 const canManageLegalEntities=manage||Boolean(identity?.legal_entities_manage);
 const canViewLegalEntities=manage||Boolean(identity?.legal_entities_view);
 const hasRestaurantAccess=(id:string)=>Boolean(identity&&(manage||identity.all_restaurants||identity.restaurant_ids.includes(id)));
 const restaurants=useMemo(()=>loadedRestaurants.filter(value=>hasRestaurantAccess(value.id)),[loadedRestaurants,identity,manage]);
 const allowed=capabilities.status==='ready'?capabilities.allowed:null;
 const groups=useMemo(()=>navigationForAccess(allowed,identity,location.restaurant),[allowed,identity,location.restaurant]);
 const item=navigationById.get(location.route)!;const restaurant=restaurants.find((value)=>value.id===location.restaurant);const currency=currencySettingsForCode(restaurant?.currency,currencies);
 const restaurantId=restaurant?.id??'';const scoped=item.route.scope==='restaurant';
 const independentGlobal=(route:CloudRouteId)=>['delivery-server','platform-access','licenses','references'].includes(route);
 const canNavigate=(route:CloudRouteId,section?:string,targetRestaurantId=location.restaurant)=>(independentGlobal(route)||!targetRestaurantId||hasRestaurantAccess(targetRestaurantId))&&isRouteAccessible(route,allowed,identity,targetRestaurantId)&&
  (route!=='restaurants'||!section||canOpenRestaurantSection(section as RestaurantSectionId,entitlements,manage,canDevices,isSystem,canManageLegalEntities));
 const go=(route:CloudRouteId,section?:string,tab?:string,reportingScope:ReportingScope={})=>{if(!canNavigate(route,section))return;navigate({route,section:(section??'main') as RestaurantSectionId,tab:tab??'',document:'',...reportingScope,...(independentGlobal(route)&&location.restaurant&&!hasRestaurantAccess(location.restaurant)?{restaurant:''}:{})});setSidebarOpen(false);};
 useEffect(()=>{const key=(event:KeyboardEvent)=>{const target=event.target as HTMLElement|null;const typing=target?.closest('input,textarea,select,[contenteditable="true"]');if(typing)return;if((event.key.toLowerCase()==='k'&&(event.ctrlKey||event.metaKey))||event.key==='/'){event.preventDefault();setPaletteOpen((value)=>!value);}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[]);
 const openRecipe=(owner:string)=>{setRecipeOwner(owner);go('recipes');};
 const attention=status==='blocked'||capabilities.status==='blocked';
 const invalidContext=!independentGlobal(location.route)&&Boolean(location.restaurant)&&status==='ready'&&!restaurant;
 let content;
 const accessible=canNavigate(location.route);
 if(capabilities.status==='loading'&&!accessible)content=<LoadingSkeleton cards={3}/>;
 else if(!accessible||invalidContext)content=<EmptyState title={t('workspace.noAccess')} description={t('workspace.noAccessBody')}/>;
 else if(scoped&&!restaurantId)content=<div className="ui-section"><EmptyState title={t('restaurants.actionRequiredTitle')} description={t('restaurants.actionRequiredBody')}/><div className="mt-4 flex gap-2"><Button onClick={()=>go('restaurants')}>{t('restaurants.openDirectory')}</Button></div></div>;
 else switch(location.route){
  case 'finance':content=<FinancePage restaurantId={restaurantId} restaurants={restaurants} currencies={currencies} onOpenExpense={(document,legalEntity)=>go('finance',undefined,'expenses',{document,legalEntity})}/>;break;
   case 'dashboard':content=<DashboardPage key={restaurantId} restaurantId={restaurantId} restaurants={restaurants} currencies={currencies} allowedCapabilities={allowed} canNavigate={canNavigate} onNavigate={go} isSystemAccount={isSystem}/>;break;
  case 'restaurants':content=<RestaurantWorkspace canManageLegalEntities={canManageLegalEntities} canViewLegalEntities={canViewLegalEntities} restaurants={restaurants} onReload={reload} currencies={currencies} isSystemAccount={isSystem} canManageEdgeDevices={canDevices} canManageDeliveryAssignment={manage} canManageWarehouses={canWarehouses} selectedRestaurantId={restaurantId} onSelectRestaurant={(id)=>navigate({restaurant:id,salesPoint:'',legalEntity:'',document:''})} entitlements={entitlements} section={location.section} onSectionChange={(section)=>navigate({section})} highlightFloorPlanId={highlightFloorPlanId} onOpenFloorPlanInFloor={(floorPlan)=>{setHighlightFloorPlanId(floorPlan);go('restaurants','floor');}}/>;break;
  case 'catalog':content=<CatalogPage entitlements={entitlements} key={restaurantId} restaurantId={restaurantId} restaurantCurrency={restaurant?.currency??currency.code} currencySettings={currency} currencies={currencies} restaurants={restaurants} onOpenRecipeDraft={openRecipe}/>;break;
  case 'pricing-taxes':content=<PricingPage restaurantId="" restaurantName="" currencySettings={currency} restaurantCurrency="" restaurants={restaurants} currencies={currencies}/>;break;
  case 'staff-permissions':case 'roles':content=<StaffPage key={identity?.employee_id} entitlements={entitlements} view={location.route==='roles'?'roles':'employees'}/>;break;
  case 'references':content=<ReferencesPage onChanged={reloadCurrencies} restaurantId={restaurantId} entitlements={entitlements} restaurants={restaurants} currencies={currencies}/>;break;
  case 'receipt-templates':content=<ReceiptTemplatesPage entitlements={entitlements}/>;break;
  case 'inventory':content=<InventoryPage key={restaurantId} restaurantId={restaurantId} onNavigate={go}/>;break;
  case 'recipes':content=<RecipesPage key={restaurantId} restaurantId={restaurantId} initialRecipeOwnerId={recipeOwner} onInitialRecipeOwnerConsumed={()=>setRecipeOwner('')}/>;break;
  case 'suppliers':content=<SuppliersPage currencies={currencies}/>;break;
  case 'reports':content=<ReportsPage key={restaurantId} restaurantId={restaurantId} restaurantName={restaurant?.name} restaurantCurrency={restaurant?.currency} businessDayBoundaryLocalTime={restaurant?.business_day_boundary_local_time} restaurantTimezone={restaurant?.timezone} currencySettings={currency} entitlements={entitlements} onOpenExpense={(document)=>go('finance',undefined,'expenses',{document})}/>;break;
  case 'stop-list':content=<StopListPage key={restaurantId} restaurantId={restaurantId}/>;break;
  case 'licenses':content=<LicensesPage key={JSON.stringify([identity?.employee_id,location.restaurant])}/>;break;
 }
 return <div className="ui-app">
  <header className="ui-header">
   <button type="button" className="ui-header-button ui-mobile-toggle" aria-label={t(sidebarOpen?'nav.closeMenu':'nav.openMenu')} aria-expanded={sidebarOpen} onClick={()=>setSidebarOpen((value)=>!value)}><Menu className="h-4 w-4"/></button>
   <div className="ui-brand"><img src="/brand/plice-mark.svg" alt="" className="h-7 w-6"/><span>Plice</span><small>Cloud</small></div><div className="ui-header-divider"/>
   <RestaurantSelector restaurants={restaurants} status={status} error={error} selectedRestaurantId={restaurantId} onSelectRestaurant={(id)=>navigate({restaurant:id,salesPoint:'',legalEntity:'',document:''})} onRetry={()=>void reload()}/>
   <span className="ui-header-section" data-current-section title={t(accessible?item.labelKey:'workspace.noAccess')}>{t(accessible?item.labelKey:'workspace.noAccess')}</span>
   <button type="button" className="ui-search-trigger" aria-label={t('workspace.search')} onClick={()=>setPaletteOpen(true)}><Search className="h-4 w-4"/><span>{t('workspace.search')}</span><kbd>Ctrl K</kbd></button>
   <button ref={notificationRef} type="button" className="ui-header-button relative" aria-label={t('workspace.notifications')} aria-expanded={notificationsOpen} onClick={()=>setNotificationsOpen((value)=>!value)}><Bell className="h-4 w-4"/>{attention?<span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-pos-danger"/>:null}</button>
   <ProfileMenu/>
  </header>
  {sidebarOpen?<div className="ui-drawer-backdrop" role="presentation" onClick={()=>setSidebarOpen(false)}/>:null}
  <Sidebar items={groups} activeRouteId={location.route} isRestaurantSelected={Boolean(restaurantId)} isOpen={sidebarOpen} onNavigate={go} onClose={()=>setSidebarOpen(false)}/>
  <main className={`ui-main${accessible&&location.route==='roles'?' ui-main-roles':''}`} id="cloud-main"><div className={`ui-page${accessible&&location.route==='roles'?' ui-page-roles':''}`}><header className="ui-page-head"><div><p className="text-xs">{restaurant?.name??t('restaurants.selectorAll')}</p><h1>{t(accessible?item.labelKey:'workspace.noAccess')}</h1></div></header><ReportingScopeContext.Provider value={{scope:location,onChange:patch=>navigate(patch)}}><WorkspaceTabsContext.Provider key={`${location.route}:${restaurantId}`} value={{tab:location.tab,onChange:(tab)=>navigate({tab})}}>{accessible&&location.route==='roles'?<div className="ui-roles-content">{content}</div>:content}</WorkspaceTabsContext.Provider></ReportingScopeContext.Provider></div></main>
  <CommandPalette open={paletteOpen} onClose={()=>setPaletteOpen(false)} items={groups.flatMap((group)=>group.children)} onNavigate={go}/>
  <Popover open={notificationsOpen} anchorRef={notificationRef} onClose={()=>setNotificationsOpen(false)} align="end" className="ui-popover"><p className="border-b border-pos-border px-4 py-2 font-medium">{t('workspace.notifications')}</p>{status==='blocked'?<button type="button" className="ui-menu-item" onClick={()=>{setNotificationsOpen(false);void reload();}}>{t('workspace.restaurantLoadError')}</button>:null}{capabilities.status==='blocked'?<button type="button" className="ui-menu-item" onClick={()=>{setNotificationsOpen(false);go('licenses');}}>{t('workspace.licenseAttention')}</button>:null}{!attention?<p className="px-4 py-3 text-pos-text-secondary">{t('workspace.noNotifications')}</p>:null}</Popover>
 </div>;
}

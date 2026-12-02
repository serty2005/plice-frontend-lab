import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { POSFeatureProviders } from './app/POSFeatureProviders';
import { availableDestinations, resolveRoleLayout, type RoleLayout, type RoleLayoutModeId, type RoleLayoutTabId } from './app/roleLayout';
import {
  activeRoleLayoutSegment,
  locateRoleLayoutDelivery,
  locateRoleLayoutPosSection,
  resolveRoleLayoutScreen,
  roleLayoutSegmentSection,
  type RoleLayoutScreen,
  type RoleLayoutScreenSegment,
  type RoleLayoutView,
} from './app/roleLayoutNavigation';
import { useRoleLayoutsEnabled } from './app/useRoleLayoutsEnabled';
import { useAuth } from './features/auth/useAuth';
import { useCash } from './features/cash/useCash';
import { useExchange } from './features/exchange/useExchange';
import { useOrder } from './features/order/useOrder';
import { usePOSNavigation } from './features/platform/usePOSNavigation';
import { useReference } from './features/reference/useReference';
import { useStaff } from './features/staff/useStaff';
import { useTerminal } from './features/terminal/useTerminal';
import { useTopology } from './features/topology/useTopology';
import { InfoCenterProvider, useInfoCenter, type InfoCenterLevel, type InfoCenterPageHint, type InfoCenterItem } from './context/InfoCenterContext';
import { PinLogin } from './components/PinLogin';
import { POSFloorSection } from './components/floor/POSFloorSection';
import { POSOrderSection } from './components/menu/POSOrderSection';
import { POSActivitySection } from './components/activity/POSActivitySection';
import { POSReportsSection } from './components/reports/POSReportsSection';
import { POSCashSection } from './components/cash/POSCashSection';
import { DeliveryOrderEditor } from './components/delivery/DeliveryOrderEditor';
import { POSDeliverySection, type DeliveryQueueSummary } from './components/delivery/POSDeliverySection';
import { ManagerControlJournal } from './components/manager/ManagerControlJournal';
import { ManagerShiftBoard, type DeliveryTargetRef } from './components/manager/ManagerShiftBoard';
import { activeIncidentCount, managerBusinessDate } from './components/manager/managerLayoutModel';
import { useDeliveryNotifications, unlockDeliveryAudio } from './components/delivery/DeliveryNotifications';
import { KitchenLayoutOrders } from './components/kitchen/KitchenLayoutOrders';
import { kitchenBoard, type KitchenStationFilter } from './components/kitchen/kitchenLayoutModel';
import { POSKitchenSection } from './components/kitchen/POSKitchenSection';
import { useKitchenOrderQueue } from './components/kitchen/useKitchenOrderQueue';
import { POSWaiterSection } from './components/waiter/POSWaiterSection';
import { I18nProvider, useI18n } from './shared/i18n/I18nProvider';
import { TouchKeyboardProvider } from './shared/keyboard/TouchKeyboardContext';
import { TouchKeyboardPanel } from './shared/keyboard/TouchKeyboardPanel';
import type { Messages } from './shared/i18n/ru';
import { 
  Armchair, 
  ReceiptText, 
  Wallet, 
  BarChart3, 
  Check,
  Trash2,
  Info,
  Lock, 
  Menu, 
  X, 
  ShieldAlert,
  Wifi,
  WifiOff,
  ChefHat,
  Files,
  Monitor,
  Settings,
  UserCheck,
  RefreshCw,
  Truck,
  Utensils,
  Store,
  Flame,
  PackageCheck,
  Ban,
  BookOpen,
  Package,
  Banknote,
  ScanLine,
  Activity,
} from 'lucide-react';
import { PosBanner, PosBottomNav, PosButton, PosIconButton, PosSelectableTile, PosDialog, PosSegmentedControl } from './shared/ui';
import { intlLocale } from './shared/dateTime';
import { useDialogFocus } from './shared/ui/useDialogFocus';
import { TerminalPreferences } from './components/TerminalPreferences';
import { PliceWordmark } from './shared/brand/PliceBrand';
import { permissions, type POSSection } from './types';
import { hasEntitlement } from './shared/licenseModules';

const noEntitlements: Record<string, boolean> = {};

function POSAppShellContent() {
  const { currentSection, setCurrentSection } = usePOSNavigation();
  const { currentOperator, closeEmployeeShift } = useStaff();
  const { logout, entitlements, entitlementsReady, authSnapshot } = useAuth();
  const { activeOrders, currentOrder, selectActiveOrder } = useOrder();
  const { cashSession, cashSessionCloseSummary } = useCash();
  const { selectedTableId, tables } = useTopology();
  const { syncStatus, syncRevision, outboxCount, syncDetails, refreshSyncStatus } = useExchange();
  const { appVersion } = useTerminal();
  const {
    notifications,
    allNotifications,
    pageHints,
    unreadCount,
    pushNotification,
    markNotificationRead,
    acknowledgeNotification,
    deleteNotification,
    clearAcknowledged,
    registerPageHints,
    setActiveScope,
  } = useInfoCenter();
  const { t, messages, locale } = useI18n();
  const availableEntitlements = entitlementsReady ? entitlements : noEntitlements;
  const canAccessDelivery = hasEntitlement(availableEntitlements, 'delivery') && (currentOperator?.permissions.includes(permissions.DELIVERY_MANAGE) ?? false);

  const [isSideMenuOpen, setSideMenuOpen] = useState<boolean>(false);
  const [isSyncSummaryOpen, setSyncSummaryOpen] = useState(false);
  const [deliveryEditor, setDeliveryEditor] = useState<{ kind: 'fulfillment'; id: string; orderId: string; system: boolean; scope: string } | null>(null);
  const deliveryEditorScope = JSON.stringify([authSnapshot.sessionId, authSnapshot.nodeDeviceId, authSnapshot.clientDeviceId, authSnapshot.actorEmployeeId, authSnapshot.restaurantId]);
  useEffect(() => { setDeliveryEditor(null); }, [deliveryEditorScope, canAccessDelivery]);
  const [isInfoCenterOpen, setInfoCenterOpen] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<string>('');
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeDrawer = useCallback(() => setSideMenuOpen(false), []);
  useDialogFocus(isSideMenuOpen, drawerRef, closeDrawer);
  const appSurface = getAppSurface();
  const isMobileEmployeeSurface = appSurface === 'waiter';
  const [currentMode, setCurrentMode] = useState<TerminalMode>(() => appSurface === 'desktop' ? 'pos' : appSurface);
  // Раскладка по правам роли действует только при флаге ресторана из Cloud и после
  // готовности лицензий; иначе shell идёт текущим путём без изменений.
  const roleLayoutsEnabled = useRoleLayoutsEnabled();
  const operatorPermissions = currentOperator?.permissions;
  const destinations = useMemo(() => availableDestinations({ permissions: operatorPermissions ?? [], entitlements: availableEntitlements, surface: appSurface }), [appSurface, availableEntitlements, operatorPermissions]);
  const activeLayout = useMemo<RoleLayout | null>(() => {
    if (!roleLayoutsEnabled || !entitlementsReady) return null;
    const layout = resolveRoleLayout({ permissions: operatorPermissions ?? [], entitlements, surface: appSurface });
    return layout.kind === 'legacy' ? null : layout;
  }, [appSurface, entitlements, entitlementsReady, operatorPermissions, roleLayoutsEnabled]);
  const [layoutView, setLayoutView] = useState<RoleLayoutView | null>(null);
  const [layoutSegments, setLayoutSegments] = useState<Record<string, string>>({});
  const layoutScreen = activeLayout ? resolveRoleLayoutScreen(activeLayout, layoutView) : null;
  const layoutSegment = layoutScreen ? activeRoleLayoutSegment(layoutScreen, layoutSegments[layoutScreen.key]) : null;
  const deliveryNotifications = useDeliveryNotifications(canAccessDelivery && !isMobileEmployeeSurface, activeLayout ? activeLayout.kind === 'kitchen' : currentMode === 'kds');
  const [deliveryTarget, setDeliveryTarget] = useState<{ kind: 'intake' | 'fulfillment'; id: string; orderId: string } | null>(null);
  // Счётчики очереди доставки для подзаголовка шапки раскладки; читает их сам раздел доставки.
  const [deliverySummary, setDeliverySummary] = useState<DeliveryQueueSummary | null>(null);
  const [currentKdsSection, setCurrentKdsSection] = useState<'orders' | 'kitchen'>('orders');
  // Очередь повара читается один раз на shell: её делят «Очередь», «Выдача», бейджи и
  // подзаголовок; выбранный цех общий для обеих вкладок.
  const kitchenQueue = useKitchenOrderQueue(activeLayout?.kind === 'kitchen');
  const [kitchenStation, setKitchenStation] = useState<KitchenStationFilter>(null);
  const kitchenSummary = activeLayout?.kind === 'kitchen' ? kitchenBoard(kitchenQueue.orders, kitchenStation) : null;
  useEffect(() => {
    if (appSurface === 'waiter' && currentMode !== 'waiter' && currentMode !== 'settings') setCurrentMode('waiter');
    if (currentSection === 'floor' && !destinations.has('floor')) setCurrentSection('order');
    if (currentMode === 'kds' && !destinations.has('kds_orders') && !destinations.has('stop_list') && !destinations.has('recipes') && !destinations.has('kitchen_other')) setCurrentMode('pos');
    if (appSurface === 'desktop' && currentMode === 'waiter' && !hasEntitlement(availableEntitlements, 'waiter-space')) setCurrentMode('pos');
    if (currentMode === 'kds' && currentKdsSection === 'orders' && !destinations.has('kds_orders') && (destinations.has('stop_list') || destinations.has('recipes') || destinations.has('kitchen_other'))) setCurrentKdsSection('kitchen');
    if (currentMode === 'kds' && currentKdsSection === 'kitchen' && !destinations.has('stop_list') && !destinations.has('recipes') && !destinations.has('kitchen_other') && destinations.has('kds_orders')) setCurrentKdsSection('orders');
    if (currentMode === 'documents' && !destinations.has('documents')) setCurrentMode('pos');
    if (currentMode === 'delivery' && !canAccessDelivery) setCurrentMode('pos');
  }, [appSurface, availableEntitlements, canAccessDelivery, currentKdsSection, currentMode, currentSection, destinations, setCurrentSection]);

  // Часы меняют только отображение, без секундного перерендера рабочей оболочки.
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString(intlLocale(locale), { hour: '2-digit', minute: '2-digit' }));
    };
    updateTime();
    const timer = setInterval(updateTime, 30_000);
    return () => clearInterval(timer);
  }, [locale]);


  // InfoCenter scope и подсказки страницы считаются по эквиваленту текущего режима,
  // поэтому в раскладке роли они совпадают с теми же экранами без неё.
  const page = layoutScreen ? roleLayoutLegacyPage(layoutScreen, layoutSegment) : { mode: currentMode, section: currentSection, kdsSection: currentKdsSection };
  useEffect(() => {
    setActiveScope(page.mode === 'settings' ? 'settings' : 'shell', page.mode === 'pos' ? page.section : page.mode);
  }, [page.mode, page.section, setActiveScope]);

  useEffect(() => {
    registerPageHints('shell', getShellPageHints(messages, page.mode, page.section, page.kdsSection));
    return () => registerPageHints('shell', []);
  }, [page.kdsSection, page.mode, page.section, messages, registerPageHints]);

  const navigateLayoutToPosSection = useCallback((section: POSSection) => {
    if (!activeLayout) return;
    const target = locateRoleLayoutPosSection(activeLayout, section);
    if (!target) return;
    const key = target.view.kind === 'tab' ? `tab:${target.view.tab}` : `mode:${target.view.mode}`;
    setLayoutView(target.view);
    setLayoutSegments((current) => ({ ...current, [key]: target.segment }));
  }, [activeLayout]);

  // Экраны POS переключают раздел через общий currentSection (стол → заказ, оплата →
  // касса); в раскладке это открывает вкладку или режим «Ещё» с этим разделом.
  const lastSectionRef = useRef(currentSection);
  useEffect(() => {
    if (lastSectionRef.current === currentSection) return;
    lastSectionRef.current = currentSection;
    navigateLayoutToPosSection(currentSection);
  }, [currentSection, navigateLayoutToPosSection]);

  useEffect(() => {
    if (syncStatus === 'offline') {
      pushNotification({
        id: 'shell-sync-offline',
        level: 'warning',
        scope: 'shell',
        page: currentMode,
        title: t('modes.connection'),
        message: t('modes.connectionOffline'),
        source: 'shell',
      });
      return;
    }
    acknowledgeNotification('shell-sync-offline');
  }, [acknowledgeNotification, currentMode, pushNotification, syncStatus]);

  const handleSectionSelect = (section: POSSection) => {
    setCurrentMode('pos');
    setCurrentSection(section);
    setSideMenuOpen(false);
  };

  const handleModeSelect = (mode: TerminalMode) => {
    setCurrentMode(mode);
    setSideMenuOpen(false);
  };

  const openDelivery = () => {
    setSideMenuOpen(false);
    if (!canAccessDelivery) return;
    if (!activeLayout) {
      setCurrentMode('delivery');
      return;
    }
    const view = locateRoleLayoutDelivery(activeLayout);
    if (view) setLayoutView(view);
  };

  const handleLayoutViewSelect = (view: RoleLayoutView) => {
    setLayoutView(view);
    setSideMenuOpen(false);
    if (!activeLayout) return;
    const screen = resolveRoleLayoutScreen(activeLayout, view);
    const section = roleLayoutSegmentSection(activeRoleLayoutSegment(screen, layoutSegments[screen.key]));
    if (section) setCurrentSection(section);
  };

  const handleLayoutSegmentSelect = (segment: RoleLayoutScreenSegment) => {
    if (!layoutScreen) return;
    setLayoutSegments((current) => ({ ...current, [layoutScreen.key]: segment }));
    const section = roleLayoutSegmentSection(segment);
    if (section) setCurrentSection(section);
  };

  const getActiveTableDescriptor = (): string => {
    if (!destinations.has('floor') || !selectedTableId) return '';
    const table = tables.find((item) => item.id === selectedTableId);
    return table ? `${t('common.table')} ${table.number}` : '';
  };

  const getOperatorRoleLabel = (): string => {
    // Подпись раскладки выводится из прав, а не из role_id (design §3).
    if (activeLayout) return t(`roleLayout.roles.${activeLayout.kind}`);
    switch (currentOperator?.role) {
      case 'manager':
        return t('shell.roleManager');
      case 'cashier':
        return t('shell.roleCashier');
      case 'kitchen':
        return t('shell.roleKitchen');
      case 'support':
        return t('shell.roleSupport');
      case 'checker':
        return t('checker.mode');
      case 'waiter':
      default:
        return t('shell.roleWaiter');
    }
  };

  const renderDelivery = (view?: 'queue' | 'finance') => (canAccessDelivery ? (
    <POSDeliverySection
      view={view}
      layout={view !== undefined}
      onSummary={view === 'queue' ? setDeliverySummary : undefined}
      onEditOrder={target => {
        setDeliveryEditor({ ...target, kind: 'fulfillment', scope: deliveryEditorScope });
        setCurrentSection('order');
        if (activeLayout) navigateLayoutToPosSection('order');
        else setCurrentMode('pos');
      }}
      notificationTarget={deliveryTarget}
      onOpened={(kind, id, orderId) => { deliveryNotifications.markOpened(kind, id, orderId); setDeliveryTarget(null); }}
      unreadKeys={deliveryNotifications.unread}
    />
  ) : null);

  // saleLayout — «Касса» управляющего по макету v3; в остальных местах заказ прежний.
  const renderPosSection = (section: POSSection, saleLayout = false) => {
    if (!destinations.has(section)) return null;
    switch (section) {
      case 'floor':
        return <POSFloorSection />;
      case 'order':
        return canAccessDelivery && deliveryEditor && deliveryEditor.scope === deliveryEditorScope && currentOrder?.id === deliveryEditor.orderId
          ? <DeliveryOrderEditor fulfillmentId={deliveryEditor.id} system={deliveryEditor.system} onBack={() => { setDeliveryTarget(deliveryEditor); setDeliveryEditor(null); openDelivery(); }} />
          : <POSOrderSection layout={saleLayout} />;
      case 'activity':
        return <POSActivitySection />;
      case 'reports':
        return <POSReportsSection />;
      case 'cash':
        return <POSCashSection />;
      default:
        return null;
    }
  };

  const openLayoutPosSection = (section: POSSection) => {
    setCurrentSection(section);
    navigateLayoutToPosSection(section);
  };

  // Переходы «Смены» ведут в текущие экраны раскладки: вкладки, сегменты и режимы «Ещё».
  const managerShiftBoard = (
    <ManagerShiftBoard
      onOpenSale={() => handleLayoutViewSelect({ kind: 'tab', tab: 'sale' })}
      onOpenCashShift={() => openLayoutPosSection('cash')}
      onOpenSync={() => { setSyncSummaryOpen(true); void refreshSyncStatus?.(); }}
      onOpenKitchen={() => handleLayoutViewSelect({ kind: 'mode', mode: 'kds' })}
      onOpenDelivery={(target?: DeliveryTargetRef) => { if (target) setDeliveryTarget(target); openDelivery(); }}
      onOpenPaymentRecovery={(orderId) => {
        if (orderId) void selectActiveOrder(orderId);
        openLayoutPosSection('order');
      }}
    />
  );

  // Вкладки раскладки переиспользуют текущие экраны; права внутри экранов не меняются.
  const renderLayoutScreen = (screen: RoleLayoutScreen, segment: RoleLayoutScreenSegment | null) => {
    if (segment === 'control') return <ManagerControlJournal />;
    const section = roleLayoutSegmentSection(segment);
    if (section) return renderPosSection(section, screen.view.kind === 'tab' && screen.view.tab === 'sale');
    if (screen.view.kind === 'mode') {
      switch (screen.view.mode) {
        case 'kds':
          return <POSKitchenSection section={segment === 'kitchen' ? 'kitchen' : 'orders'} />;
        case 'documents':
          return <POSKitchenSection section="stock" documentsMode />;
        case 'delivery':
          return renderDelivery();
        default:
          return null;
      }
    }
    switch (screen.view.tab) {
      case 'shift':
        return managerShiftBoard;
      case 'queue':
      case 'ready':
        return <KitchenLayoutOrders view={screen.view.tab} queue={kitchenQueue} station={kitchenStation} onStationChange={setKitchenStation} />;
      case 'stop_list':
        return <POSKitchenSection key="stop_list" section="kitchen" kitchenTabs={['stop_list']} layout />;
      case 'recipes':
        // Предложение товара и «Мои предложения» входят в техкарты макета v3.
        return <POSKitchenSection key="recipes" section="kitchen" kitchenTabs={['recipes', 'suggestions', 'my_proposals']} layout />;
      case 'documents':
        return <POSKitchenSection section="stock" documentsMode layout />;
      case 'delivery_queue':
        return renderDelivery('queue');
      case 'delivery_finance':
        return renderDelivery('finance');
      default:
        return null;
    }
  };

  const renderCurrentSection = () => {
    if (layoutScreen) return renderLayoutScreen(layoutScreen, layoutSegment);
    if (currentMode === 'kds') {
      if (currentKdsSection === 'orders' ? !destinations.has('kds_orders') : !destinations.has('stop_list') && !destinations.has('recipes') && !destinations.has('kitchen_other')) return null;
      return <POSKitchenSection section={currentKdsSection} />;
    }
    if (currentMode === 'documents') {
      if (!destinations.has('documents')) return null;
      return <POSKitchenSection section="stock" documentsMode />;
    }
    if (currentMode === 'waiter') {
      if (!hasEntitlement(availableEntitlements, 'waiter-space') || !operatorPermissions?.includes(permissions.ORDER_VIEW)) return null;
      return <POSWaiterSection />;
    }
    if (currentMode === 'delivery') {
      return renderDelivery();
    }
    return renderPosSection(currentSection);
  };

  const navItems = [
    { id: 'floor', label: t('sections.floor'), icon: Armchair },
    { id: 'order', label: t('sections.order'), icon: Utensils },
    { id: 'activity', label: t('sections.activity'), icon: ReceiptText },
    { id: 'reports', label: t('sections.reports'), icon: BarChart3 },
    { id: 'cash', label: t('sections.cash'), icon: Wallet },
  ].filter((item) =>
    destinations.has(item.id as POSSection),
  );

  const desktopModeItems = [
    { id: 'pos', label: t('modes.pos'), icon: Monitor },
    { id: 'kds', label: t('modes.kds'), icon: ChefHat },
    { id: 'documents', label: t('documents.title'), icon: Files },
    { id: 'delivery', label: t('sections.delivery'), icon: Truck },
  ] satisfies Array<{ id: RoleLayoutModeId; label: string; icon: ShellIcon }>;

  // Мобильный официант не переходит в кассовые режимы; настройки сохраняют свои permission gates.
  const modeItems = ((isMobileEmployeeSurface ? [
    { id: 'waiter', label: t('waiter.title'), icon: UserCheck },
  ] : desktopModeItems) satisfies Array<{ id: TerminalMode; label: string; icon: ShellIcon; badge?: string }>).filter((item) =>
    (item.id !== 'pos' || navItems.length > 0) &&
    (item.id !== 'kds' || destinations.has('kds_orders') || destinations.has('stop_list') || destinations.has('recipes') || destinations.has('kitchen_other')) &&
    (item.id !== 'documents' || destinations.has('documents')) &&
    (item.id !== 'delivery' || canAccessDelivery),
  );

  const kdsNavItems = [
    { id: 'orders', label: t('kitchen.navOrders'), icon: ReceiptText },
    { id: 'kitchen', label: t('kitchen.navKitchen'), icon: ChefHat },
  ].filter((item) => item.id === 'orders' ? destinations.has('kds_orders') : destinations.has('stop_list') || destinations.has('recipes') || destinations.has('kitchen_other'));

  const deliveryUnreadLabel = (label: string) => (deliveryNotifications.unread.length ? `${label} (${deliveryNotifications.unread.length})` : label);
  const layoutModeItem = (mode: RoleLayoutModeId) => desktopModeItems.find((item) => item.id === mode)!;
  // Вкладки доставки называются как экраны макета v3: «Доставка» и «Расчёты доставки».
  const layoutTabTitle = (tab: RoleLayoutTabId) => tab === 'delivery_queue' ? t('delivery.layout.queueTitle')
    : tab === 'delivery_finance' ? t('delivery.layout.financeTitle') : t(`roleLayout.tabs.${tab}`);
  const layoutScreenTitle = !layoutScreen ? '' : layoutSegment === 'control' ? t('manager.control.title') : layoutScreen.view.kind === 'tab'
    ? layoutTabTitle(layoutScreen.view.tab)
    : layoutModeItem(layoutScreen.view.mode).label;
  const layoutScreenSubtitle = (() => {
    if (layoutSegment === 'control') return t('manager.control.subtitle');
    if (layoutScreen?.view.kind === 'tab' && layoutScreen.view.tab === 'shift') {
      // Та же бизнес-дата, по которой «Смена» читает «День в цифрах».
      const businessDate = managerBusinessDate(cashSessionCloseSummary?.status === 'open' ? cashSessionCloseSummary.business_date_local : null);
      const date = new Date(`${businessDate}T00:00:00`).toLocaleDateString(intlLocale(locale), { day: 'numeric', month: 'long' });
      return cashSession?.status === 'open'
        ? t('manager.shift.subtitleCash', { date, time: new Date(cashSession.openedAt).toLocaleTimeString(intlLocale(locale), { hour: '2-digit', minute: '2-digit' }) })
        : t('manager.shift.subtitle', { date });
    }
    if (layoutScreen?.view.kind === 'tab' && layoutScreen.view.tab === 'delivery_finance') return t('delivery.layout.subtitleFinance');
    if (layoutScreen?.view.kind === 'tab' && layoutScreen.view.tab === 'delivery_queue') {
      return deliverySummary ? t('delivery.layout.subtitleQueue', { active: deliverySummary.active, decide: deliverySummary.needsDecision }) : '';
    }
    if (!kitchenSummary || layoutScreen?.view.kind !== 'tab') return '';
    const tab = layoutScreen.view.tab;
    if (tab !== 'queue' && tab !== 'ready') return '';
    const count = tab === 'queue'
      ? t('kitchen.board.subtitleQueue', { count: kitchenSummary.queueCards.length })
      : t('kitchen.board.subtitleReady', { count: kitchenSummary.readyCards.length });
    const station = kitchenSummary.station === null ? '' : kitchenSummary.station || t('kitchen.board.noStation');
    return station ? `${station} · ${count}` : count;
  })();
  const layoutTabBadge = (tab: RoleLayoutTabId) => {
    // Бейдж «Смены» — активные danger/warning инциденты InfoCenter терминала (design §3).
    const count = tab === 'shift' ? activeIncidentCount(allNotifications)
      : tab === 'delivery_queue' ? deliveryNotifications.unread.length
      : tab === 'queue' ? kitchenSummary?.queueCards.length
        : tab === 'ready' ? kitchenSummary?.readyCards.length : 0;
    return count ? count : undefined;
  };
  const layoutSegmentLabel = (segment: RoleLayoutScreenSegment) => {
    if (layoutScreen?.view.kind === 'mode' && layoutScreen.view.mode === 'pos') return t(`sections.${segment}`);
    if (segment === 'orders') return t('kitchen.navOrders');
    if (segment === 'kitchen') return t('kitchen.navKitchen');
    return t(`roleLayout.segments.${segment}`);
  };

  const renderBottomNavigation = () => {
    if (activeLayout) {
      return (
        <PosBottomNav
          items={activeLayout.tabs.map((tab) => ({
            id: tab.id,
            label: t(`roleLayout.tabs.${tab.id}`),
            icon: layoutTabIcons[tab.id],
            badge: layoutTabBadge(tab.id),
          }))}
          activeId={layoutScreen?.view.kind === 'tab' ? layoutScreen.view.tab : ''}
          idPrefix="layout-tab"
          onChange={(id) => handleLayoutViewSelect({ kind: 'tab', tab: id as RoleLayoutTabId })}
        />
      );
    }

    if (currentMode === 'pos') {
      if (navItems.length === 0) return null;
      return (
        <PosBottomNav
          items={navItems}
          activeId={currentSection}
          idPrefix="nav"
          onChange={(id) => handleSectionSelect(id as POSSection)}
        />
      );
    }

    if (currentMode === 'kds' && kdsNavItems.length > 0) {
      return (
        <PosBottomNav
          items={[...kdsNavItems]}
          activeId={currentKdsSection}
          idPrefix="nav-kds"
          horizontal
          onChange={(id) => setCurrentKdsSection(id as 'orders' | 'kitchen')}
        />
      );
    }

    return null;
  };

  return (
    <div className="pos-shell flex flex-col overflow-hidden bg-[var(--pos-bg)] text-[var(--pos-text-primary)]">
      
      <header className="pos-shell-header border-b border-[var(--pos-border)] bg-[var(--pos-surface)] px-2 sm:px-4 flex items-center justify-between gap-2 select-none shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <PosIconButton id="sidemenu-trigger-btn" onClick={() => setSideMenuOpen(true)} label={t('shell.openMenu')} icon={<Menu className="w-5 h-5" />} variant="ghost" />
          <h1 className="shrink-0"><PliceWordmark className="text-xl" markClassName="h-8 w-7" /><span className="sr-only">{t('app.title')}</span></h1>
          <div className="hidden lg:block border-l border-[var(--pos-border)] pl-4 ml-2 min-w-0">
            <div className="text-xs text-[var(--pos-text-muted)]">{getOperatorRoleLabel()}</div>
            <div className="text-sm font-semibold truncate">{currentOperator?.employeeName || t('shell.employeeFallback')}</div>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-3 text-sm min-w-0">
          {layoutScreenTitle && <span id="layout-screen-title" className="font-semibold truncate">{layoutScreenTitle}</span>}
          {layoutScreenSubtitle && <span id="layout-screen-subtitle" className="text-[var(--pos-text-muted)] truncate">{layoutScreenSubtitle}</span>}
          {getActiveTableDescriptor() && <span className="rounded-md bg-[var(--pos-action-secondary)] px-3 py-2 font-semibold truncate">{getActiveTableDescriptor()}</span>}
          {shouldShowOrdersIndicator(page.mode, activeOrders.length) && <span className="hidden xl:block text-[var(--pos-text-muted)]">{t('shell.orders')}: {activeOrders.length}</span>}
        </div>
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <span className="hidden lg:block tabular-nums text-sm text-[var(--pos-text-muted)] mr-2">{currentTime}</span>
          <PosIconButton id="shell-sync-status" label={t('shell.syncSummary.title')} variant="ghost" onClick={() => { setSyncSummaryOpen(true); void refreshSyncStatus?.(); }} aria-haspopup="dialog" aria-expanded={isSyncSummaryOpen} icon={syncStatus === 'online' ? <Wifi className="w-5 h-5 text-[var(--pos-status-success)]" /> : <WifiOff className="w-5 h-5 text-[var(--pos-status-danger)]" />} />
          {canAccessDelivery && deliveryNotifications.unread.length > 0 && <PosButton id="shell-delivery-count" size="sm" variant="secondary" onClick={openDelivery} icon={<Truck className="w-5 h-5" />} aria-label={t('delivery.notifications.unread', { count: deliveryNotifications.unread.length })}>{deliveryNotifications.unread.length}</PosButton>}
          <ShellInfoCenterButton unreadCount={unreadCount} onOpen={() => setInfoCenterOpen(true)} />
          <PosIconButton id="lock-terminal-btn" onClick={logout} variant="ghost" label={t('shell.lock')} icon={<Lock className="w-5 h-5" />} />
        </div>
      </header>

      <PosDialog isOpen={isSyncSummaryOpen} onClose={() => setSyncSummaryOpen(false)} title={t('shell.syncSummary.title')} footer={<PosButton onClick={() => setSyncSummaryOpen(false)}>{t('common.close')}</PosButton>}>
        {syncDetails?.package_apply_failed && <p role="status" className="mb-4 text-sm">{t('shell.packageApplyFailed')}</p>}
        <dl className="space-y-4 text-sm">
          <div><dt className="text-[var(--pos-text-muted)]">{t('shell.syncSummary.cloud')}</dt><dd>{t(syncDetails?.cloud_connection === 'update_required' ? 'shell.syncSummary.updateRequired' : syncDetails?.cloud_connection === 'online' ? 'shell.syncSummary.online' : syncDetails?.cloud_connection === 'offline' ? 'shell.syncSummary.offline' : 'shell.syncSummary.unknown')}</dd></div>
          {syncDetails?.cloud_observed_at && <div><dt className="text-[var(--pos-text-muted)]">{t('shell.syncSummary.observed')}</dt><dd>{new Date(syncDetails.cloud_observed_at).toLocaleString(intlLocale(locale))}</dd></div>}
          <div><dt className="text-[var(--pos-text-muted)]">{t('shell.syncSummary.received')}</dt><dd className="tabular-nums">{syncDetails ? syncRevision : '—'}</dd></div>
          <div><dt className="text-[var(--pos-text-muted)]">{t('shell.syncSummary.pending')}</dt><dd className="tabular-nums">{syncDetails ? syncDetails.pending + syncDetails.processing : '—'}</dd></div>
          <div><dt className="text-[var(--pos-text-muted)]">{t('shell.syncSummary.failed')}</dt><dd className="tabular-nums">{syncDetails ? syncDetails.failed + syncDetails.suspended : '—'}</dd></div>
        </dl>
      </PosDialog>

      <InfoCenterPopup
        notification={notifications[0]}
        onAcknowledge={acknowledgeNotification}
        onOpen={canAccessDelivery ? (notification) => {
          if (notification.source !== 'delivery-new') return;
          const [, kind, id, orderId] = notification.key.split(':');
          if (kind !== 'intake' && kind !== 'fulfillment') return;
          setDeliveryTarget({ kind, id, orderId: orderId ?? '' });
          openDelivery();
        } : undefined}
      />

      {/* Второй уровень раскладки — сегменты под шапкой, а не новые вкладки (макет v3). */}
      {layoutScreen && layoutScreen.segments.length > 1 && (
        <nav aria-label={t('roleLayout.segmentsLabel')} className="shrink-0 border-b border-[var(--pos-border)] bg-[var(--pos-surface)] px-3 py-2">
          <PosSegmentedControl
            idPrefix="layout-segment"
            items={layoutScreen.segments.map((segment) => ({ id: segment, label: layoutSegmentLabel(segment) }))}
            activeId={layoutSegment ?? ''}
            onChange={(id) => handleLayoutSegmentSelect(id as RoleLayoutScreenSegment)}
          />
        </nav>
      )}

      {/* 2. Primary section workspace container */}
      <main className="flex-1 flex min-h-0 min-w-0 relative overflow-auto">
        {renderCurrentSection()}
      </main>

      {/* Режим официанта содержит собственную навигацию в рабочей области. */}
      {(activeLayout || currentMode === 'pos' && navItems.length > 0 || currentMode === 'kds' && kdsNavItems.length > 0) && (
        <footer className="pos-shell-footer border-t border-[var(--pos-border)] bg-[var(--pos-surface)] flex items-center justify-between select-none shrink-0">
          {renderBottomNavigation()}
        </footer>
      )}

      {/* 4. Collapsible side section menu drawers overlay */}
      {isSideMenuOpen && (
        <div className="fixed inset-0 z-50 flex">
          {/* Clickable Backdrop overlay drawer */}
          <div 
            className="fixed inset-0 bg-neutral-950/60 transition-opacity duration-200"
            onClick={() => setSideMenuOpen(false)}
          />

          {/* Sliding box Container */}
          <div ref={drawerRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t('shell.openMenu')} className="pos-shell-drawer relative bg-[var(--pos-surface)] border-r border-[var(--pos-border)] h-full overflow-y-auto flex flex-col justify-between shadow-2xl z-10 select-none">
            
            {/* Панель меню прокручивается целиком (overflow-y-auto): на коротком вьюпорте, например в альбоме
                телефона, блоки держат высоту контента (shrink-0), иначе список режимов уходил под нижний блок. */}
            {/* Drawer top list */}
            <div className="flex flex-col shrink-0">
              {/* Profile card summary */}
              <div className="p-6 border-b border-[var(--pos-border)] bg-[var(--pos-surface-raised)] flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 bg-[var(--pos-action-primary)] flex items-center justify-center p-2 rounded-[var(--pos-radius-control)] shrink-0 text-[var(--pos-on-action)] font-sans font-bold">
                    {currentOperator ? currentOperator.employeeName.charAt(0) : 'U'}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-sans text-xs md:text-sm font-bold text-[var(--pos-text-primary)] leading-tight truncate">
                      {currentOperator ? currentOperator.employeeName : t('shell.guest')}
                    </h4>
                    <span className="font-sans text-xs font-bold text-[var(--pos-text-muted)] tracking-normal leading-none mt-1 block">
                      {getOperatorRoleLabel()}
                    </span>
                  </div>
                </div>

                <PosIconButton
                  id="close-drawer-btn"
                  onClick={() => setSideMenuOpen(false)}
                  size="sm"
                  label={t('common.close')}
                  icon={<X className="w-4 h-4" />}
                />
              </div>

              {/* Боковое меню выбирает раздел, его рабочие вкладки остаются внутри. */}
              <nav className="py-3 space-y-1" aria-label={t('shell.sections')}>
                {/* В раскладке роли меню показывает только «Ещё»: разделы, не вошедшие во вкладки. */}
                {activeLayout && activeLayout.overflow.length > 0 && <div className="px-6 pb-1 font-sans text-xs font-bold text-[var(--pos-text-muted)]">{t('roleLayout.more')}</div>}
                {activeLayout && activeLayout.overflow.map((item) => {
                  const meta = layoutModeItem(item.mode);
                  return (
                    <ShellDrawerButton
                      key={item.mode}
                      id={`drawer-mode-${item.mode}`}
                      label={item.mode === 'delivery' ? deliveryUnreadLabel(meta.label) : meta.label}
                      icon={meta.icon}
                      active={layoutScreen?.view.kind === 'mode' && layoutScreen.view.mode === item.mode}
                      onClick={() => handleLayoutViewSelect({ kind: 'mode', mode: item.mode })}
                    />
                  );
                })}
                {!activeLayout && modeItems.map((item) => {
                  const isActive = currentMode === item.id;
                  return (
                    <ShellDrawerButton
                      key={item.id}
                      id={`drawer-mode-${item.id}`}
                      label={item.id === 'delivery' ? deliveryUnreadLabel(item.label) : item.label}
                      icon={item.icon}
                      active={isActive}
                      onClick={() => handleModeSelect(item.id)}
                    />
                  );
                })}
              </nav>

            </div>

            {/* Shift and Outbox diagnostics summary in bottom drawers */}
            <div className="p-6 border-t border-[var(--pos-border)] bg-[var(--pos-surface-raised)]/30 space-y-4 shrink-0">
              
              {/* Safeguard warnings */}
              {currentOperator?.role === 'waiter' && (
                <div className="p-3 border border-red-200 bg-red-50/10 text-red-500 rounded-[var(--pos-radius-control)] flex items-start gap-1.5 text-xs">
                  <ShieldAlert className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                  <span>{t('blocks.waiterNotice')}</span>
                </div>
              )}

              {/* Mini Diagnostic strip */}
              <div className="space-y-1.5 font-sans text-xs text-[var(--pos-text-muted)] tracking-normal leading-none select-none">
                <div className="font-bold text-[var(--pos-text-secondary)]">{t('modes.serviceData')}</div>
                <div>{t('modes.cloudRevision')}: {syncRevision || t('common.notAvailable')}</div>
                <div>{t('modes.edgeDbVersion')}: {appVersion}</div>
                <div>{t('modes.eventBuffer')}: {outboxCount}</div>
                <div className="flex items-center gap-1 mt-1 font-bold">
                  <div className={`w-1.5 h-1.5 rounded-full ${syncStatus === 'online' ? 'bg-emerald-500' : 'bg-red-500 animate-pulse'}`} />
                  <span>{syncStatus === 'online' ? t('modes.connectionOnline') : t('modes.connectionOffline')}</span>
                </div>
              </div>

              {/* Relock entry */}
              {isMobileEmployeeSurface && (
                <PosButton
                  id="drawer-close-employee-shift-btn"
                  variant="secondary"
                  size="sm"
                  fullWidth
                  onClick={() => {
                    setSideMenuOpen(false);
                    void closeEmployeeShift();
                  }}
                  icon={<UserCheck className="w-4 h-4" />}
                >
                  {t('cash.closeShift')}
                </PosButton>
              )}
              <PosButton
                id="drawer-lock-btn"
                variant="danger"
                size="sm"
                fullWidth
                onClick={() => {
                  setSideMenuOpen(false);
                  logout();
                }}
                icon={<Lock className="w-4 h-4" />}
              >
                {t('auth.logout')}
              </PosButton>
            </div>

          </div>
        </div>
      )}

      <InfoCenterDialog
        isOpen={isInfoCenterOpen}
        pageHints={pageHints}
        notifications={allNotifications}
        onClose={() => setInfoCenterOpen(false)}
        onMarkRead={markNotificationRead}
        onAcknowledge={acknowledgeNotification}
        onDelete={deleteNotification}
        onClearAcknowledged={clearAcknowledged}
      />

    </div>
  );
}

export type TerminalMode = 'pos' | 'kds' | 'documents' | 'delivery' | 'waiter' | 'connections' | 'settings';

const layoutTabIcons: Record<RoleLayoutTabId, ShellIcon> = {
  shift: Activity,
  sale: Store,
  money: Banknote,
  reports: BarChart3,
  settings: Settings,
  queue: Flame,
  ready: PackageCheck,
  stop_list: Ban,
  recipes: BookOpen,
  documents: Package,
  delivery_queue: Truck,
  delivery_finance: Wallet,
  checker: ScanLine,
};

/** Эквивалент экрана раскладки в терминах текущих режимов: для InfoCenter scope и подсказок. */
function roleLayoutLegacyPage(screen: RoleLayoutScreen, segment: RoleLayoutScreenSegment | null): { mode: TerminalMode; section: POSSection; kdsSection: 'orders' | 'kitchen' } {
  const section = roleLayoutSegmentSection(segment);
  if (section) return { mode: 'pos', section, kdsSection: 'orders' };
  if (screen.view.kind === 'mode') {
    const mode = screen.view.mode;
    return { mode, section: 'floor', kdsSection: segment === 'kitchen' ? 'kitchen' : 'orders' };
  }
  switch (screen.view.tab) {
    // «Смена» и «Контроль» — сводки управляющего, по смыслу ближе всего к отчётам.
    case 'shift':
    case 'reports':
      return { mode: 'pos', section: 'reports', kdsSection: 'orders' };
    case 'queue':
    case 'ready':
      return { mode: 'kds', section: 'floor', kdsSection: 'orders' };
    case 'stop_list':
    case 'recipes':
      return { mode: 'kds', section: 'floor', kdsSection: 'kitchen' };
    case 'documents':
      return { mode: 'documents', section: 'floor', kdsSection: 'orders' };
    case 'delivery_queue':
    case 'delivery_finance':
      return { mode: 'delivery', section: 'floor', kdsSection: 'orders' };
    default:
      return { mode: 'connections', section: 'floor', kdsSection: 'orders' };
  }
}

function getAppSurface(): 'desktop' | 'waiter' {
  if (typeof window === 'undefined') return 'desktop';
  if (window.location.pathname.startsWith('/mobile/waiter')) return 'waiter';
  return 'desktop';
}

type ShellIcon = React.ComponentType<{ className?: string }>;
interface ShellDrawerButtonProps {
  id: string;
  label: string;
  icon: ShellIcon;
  active: boolean;
  onClick: () => void;
  key?: React.Key;
}

function ShellDrawerButton({
  id,
  label,
  icon: Icon,
  active,
  onClick,
}: ShellDrawerButtonProps) {
  return (
    <PosSelectableTile
      id={id}
      active={active}
      onClick={onClick}
      className={`w-full h-12 px-6 flex items-center gap-4 text-left font-sans font-semibold transition-colors border-none cursor-pointer ${
        active
          ? 'bg-[var(--pos-action-secondary)] text-[var(--pos-text-primary)] font-bold border-l-4 border-l-[var(--pos-action-primary)]'
          : 'bg-transparent text-[var(--pos-text-secondary)] hover:bg-[var(--pos-surface-raised)]'
      }`}
    >
      <Icon className="w-4.5 h-4.5 shrink-0" />
      <span className="text-xs tracking-normal">{label}</span>
    </PosSelectableTile>
  );
}

export function shouldShowOrdersIndicator(currentMode: TerminalMode, activeOrderCount: number) {
  return activeOrderCount > 0 && (currentMode === 'pos' || currentMode === 'kds' || currentMode === 'waiter');
}

function getShellPageHints(messages: Messages, currentMode: TerminalMode, currentSection: POSSection, currentKdsSection: 'orders' | 'kitchen'): InfoCenterPageHint[] {
  const titleByPosSection: Record<POSSection, string> = {
    floor: messages.sections.floor,
    order: messages.sections.order,
    activity: messages.sections.activity,
    reports: messages.sections.reports,
    cash: messages.sections.cash,
  };
  const kdsTitle = {
    orders: messages.kitchen.navOrders,
    kitchen: messages.kitchen.navKitchen,
  }[currentKdsSection];
  const hint = (title: string, message: string, page: string = currentMode, id: string = `shell-page-${page}`): InfoCenterPageHint => ({
    id,
    scope: 'shell',
    page,
    level: 'info',
    title,
    message,
    source: 'shell',
  });

  if (currentMode === 'settings') return [hint(messages.settings.title, messages.settings.drawerLabel)];
  if (currentMode === 'delivery') return [hint(messages.delivery.title, messages.delivery.subtitle)];
  if (currentMode === 'documents') return [hint(messages.documents.title, messages.documents.subtitle)];
  if (currentMode === 'connections') {
    return [
      hint(messages.connections.title, messages.connections.subtitle, 'connections'),
      hint(messages.connections.httpsWarningTitle, messages.connections.httpsWarning, 'connections', 'connections-https-warning'),
      hint(messages.connections.securityTitle, messages.connections.localSecurity, 'connections', 'connections-security'),
    ];
  }
  if (currentMode === 'kds') return [hint(messages.modes.kds, kdsTitle)];
  if (currentMode === 'waiter') {
    return [
      hint(messages.waiter.title, messages.waiter.subtitle),
      hint(messages.waiter.title, messages.waiter.noFinancialAuthority, 'waiter', 'waiter-financial-authority'),
    ];
  }
  const hints = [hint(messages.modes.pos, titleByPosSection[currentSection], currentSection)];
  if (currentSection === 'activity') hints.push(hint(messages.sections.activity, messages.activity.historyLimitHint, 'activity', 'activity-history-limit'));
  if (currentSection === 'reports') hints.push(hint(messages.reports.cloudBoundaryNoticeTitle, messages.reports.cloudBoundaryNotice, 'reports', 'reports-cloud-boundary'));
  return hints;
}

export function ShellInfoCenterButton({ unreadCount, onOpen }: { unreadCount: number; onOpen: () => void }) {
  const { t } = useI18n();
  return (
    <div className="relative">
      <PosIconButton
        id="shell-info-center-btn"
        label={unreadCount > 0 ? t('infoCenter.withUnread', { count: unreadCount }) : t('infoCenter.title')}
        onClick={onOpen}
        icon={<Info className="w-5 h-5" />}
      />
      {unreadCount > 0 && (
        <span className="absolute -right-1 -top-1 rounded-full min-w-5 h-5 px-1 border border-[var(--pos-surface)] bg-[var(--pos-status-danger)] text-[var(--pos-on-action)] font-sans text-xs font-black leading-5 text-center tabular-nums">
          {unreadCount}
        </span>
      )}
    </div>
  );
}

export function handleInfoCenterKeyDown(event: Pick<KeyboardEvent, 'key'>, onClose: () => void) {
  if (event.key === 'Escape') onClose();
}

export function InfoCenterBackdrop({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={t('infoCenter.close')}
      className="fixed inset-0 bg-neutral-950/70"
      onClick={onClose}
    />
  );
}

export function InfoCenterDialog({
  isOpen,
  pageHints,
  notifications,
  onClose,
  onMarkRead,
  onAcknowledge,
  onDelete,
  onClearAcknowledged,
}: {
  isOpen: boolean;
  pageHints: InfoCenterPageHint[];
  notifications: InfoCenterItem[];
  onClose: () => void;
  onMarkRead: (id: string) => void;
  onAcknowledge: (id: string) => void;
  onDelete: (id: string) => void;
  onClearAcknowledged: () => void;
}) {
  const { t } = useI18n();
  const [tab, setTab] = useState('messages');
  const [dangerDeleteId, setDangerDeleteId] = useState<string | null>(null);
  const visibleDeleteId = isOpen && notifications.some(item => item.id === dangerDeleteId) ? dangerDeleteId : null;
  useEffect(() => { if (!visibleDeleteId) setDangerDeleteId(null); }, [visibleDeleteId]);
  return (
    <>
    <PosDialog isOpen={isOpen} onClose={onClose} title={t('infoCenter.title')} closeLabel={t('infoCenter.close')} size="wide" bodyClassName="p-0" presentation="fullscreen">
      <div className="flex items-center justify-between flex-wrap gap-2 p-3 border-b border-[var(--pos-border)]">
        <div className="md:hidden min-w-0 max-w-full"><PosSegmentedControl items={[{ id: 'messages', label: t('infoCenter.messages') }, { id: 'hints', label: t('infoCenter.pageInfo') }]} activeId={tab} onChange={setTab} /></div>
        <PosButton type="button" variant="ghost" size="sm" onClick={onClearAcknowledged}>{t('infoCenter.clearRead')}</PosButton>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 min-h-0">
          <InfoCenterColumn title={t('infoCenter.pageInfo')} className={tab === 'hints' ? '' : 'hidden md:block'}>
            <InfoCenterCard
              item={{
                level: 'info',
                title: t('infoCenter.title'),
                message: t('infoCenter.principle'),
                source: 'shell',
                createdAt: '',
                acknowledged: true,
              }}
            />
            {pageHints.length === 0 ? (
              <InfoCenterEmpty message={t('infoCenter.noMessages')} />
            ) : pageHints.map((hint) => (
              <InfoCenterCard key={hint.id} item={{ ...hint, createdAt: '', acknowledged: true }} />
            ))}
          </InfoCenterColumn>
          <InfoCenterColumn title={t('infoCenter.messages')} className={`md:border-l border-[var(--pos-border)] ${tab === 'messages' ? '' : 'hidden md:block'}`}>
            {notifications.length === 0 ? (
              <InfoCenterEmpty message={t('infoCenter.noMessages')} />
            ) : notifications.map((notification) => (
              <InfoCenterCard
                key={notification.id}
                item={notification}
                action={
                  <div className="flex flex-wrap gap-1">
                    {!notification.acknowledged && (
                      <PosIconButton
                        size="sm"
                        variant="ghost"
                        label={t('infoCenter.markRead')}
                        onClick={() => onMarkRead(notification.id)}
                        icon={<Check className="w-4 h-4" />}
                      />
                    )}
                    {!notification.acknowledged && (
                      <PosButton type="button" variant="ghost" size="sm" onClick={() => onAcknowledge(notification.id)}>
                        {t('infoCenter.acknowledge')}
                      </PosButton>
                    )}
                    <PosIconButton
                      size="sm"
                      variant="ghost"
                      label={t('infoCenter.deleteMessage')}
                      onClick={() => {
                        if (notification.level === 'danger') setDangerDeleteId(notification.id);
                        else onDelete(notification.id);
                      }}
                      icon={<Trash2 className="w-4 h-4" />}
                    />
                  </div>
                }
              />
            ))}
          </InfoCenterColumn>
      </div>
    </PosDialog>
    <PosDialog isOpen={visibleDeleteId !== null} onClose={() => setDangerDeleteId(null)} title={t('infoCenter.deleteMessage')} closeLabel={t('common.cancel')} presentation="sheet" footer={
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
        <PosButton variant="secondary" onClick={() => setDangerDeleteId(null)}>{t('common.cancel')}</PosButton>
        <PosButton variant="danger" onClick={() => { if (visibleDeleteId) onDelete(visibleDeleteId); setDangerDeleteId(null); }}>{t('infoCenter.deleteMessage')}</PosButton>
      </div>
    }><p className="text-base">{t('infoCenter.confirmDangerDelete')}</p></PosDialog>
    </>
  );
}

// Полоса участвует в раскладке shell: сообщение не перекрывает рабочие действия.
// Закрытие подтверждает уведомление, сохраняя запись в истории InfoCenter.
export function InfoCenterPopup({
  notification,
  onAcknowledge,
  onOpen,
}: {
  notification?: InfoCenterItem;
  onAcknowledge: (id: string) => void;
  onOpen?: (notification: InfoCenterItem) => void;
}) {
  const { t, messages } = useI18n();
  useEffect(() => {
    if (!notification || notification.acknowledged || !shouldAutoAcknowledgeInfoCenterPopup(notification)) return undefined;
    const timer = window.setTimeout(() => onAcknowledge(notification.id), 10_000);
    return () => window.clearTimeout(timer);
  }, [notification, onAcknowledge]);

  if (!notification || notification.acknowledged) return null;
  return (
    <section
      role="alert"
      aria-live={notification.level === 'danger' ? 'assertive' : 'polite'}
      className={`shrink-0 min-w-0 border-b bg-[var(--pos-surface)] px-4 py-2 text-left ${infoCenterLevelClasses(notification.level)}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 max-h-[20vh] overflow-y-auto break-words pos-scrollbar-thin">
          <span className="block font-sans text-xs font-black tracking-normal text-[var(--pos-text-muted)]">
            {infoCenterSourceLabel(messages, notification.source)}
          </span>
          <span className="mt-1 block font-sans text-sm font-bold text-[var(--pos-text-primary)]">
            {notification.title}
          </span>
          <span className="mt-1 block font-sans text-xs leading-relaxed text-[var(--pos-text-secondary)]">
            {notification.message}
          </span>
        </div>
        {notification.source === 'delivery-new' && onOpen && <PosButton size="sm" onClick={() => onOpen(notification)}>{t('delivery.notifications.open')}</PosButton>}
        <PosIconButton
          label={t('infoCenter.close')}
          onClick={() => onAcknowledge(notification.id)}
          icon={<X className="w-4 h-4" />}
        />
      </div>
    </section>
  );
}

export function shouldAutoAcknowledgeInfoCenterPopup(notification?: InfoCenterItem) {
  return notification?.errorCode === 'cash_session_not_open';
}

function InfoCenterColumn({ title, className = '', children }: { title: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={`min-h-0 p-4 sm:p-5 space-y-3 ${className}`}>
      <h3 className="font-sans text-xs font-black tracking-normal text-[var(--pos-text-muted)]">
        {title}
      </h3>
      <div className="space-y-3">
        {children}
      </div>
    </div>
  );
}

function InfoCenterEmpty({ message }: { message: string }) {
  return (
    <div className="border border-dashed border-[var(--pos-border)] bg-[var(--pos-bg)] p-4 font-sans text-sm text-[var(--pos-text-muted)]">
      {message}
    </div>
  );
}

// InfoCenterCardItem — отображаемая часть записи InfoCenter: карточка одинаково
// рисует durable-сообщение терминала и статическую подсказку страницы.
type InfoCenterCardItem = Pick<InfoCenterItem, 'level' | 'title' | 'message' | 'source' | 'createdAt' | 'acknowledged'>
  & Partial<Pick<InfoCenterItem, 'errorCode' | 'supportDetails'>>;

function InfoCenterCard({ item, action }: { item: InfoCenterCardItem; action?: React.ReactNode }) {
  const { locale, messages } = useI18n();
  return (
    <article
      role={!item.acknowledged && item.level === 'danger' ? 'alert' : !item.acknowledged && item.level === 'warning' ? 'status' : undefined}
      className={`border rounded-[var(--pos-radius-panel)] p-4 bg-[var(--pos-bg)] ${infoCenterLevelClasses(item.level)}`}
    >
      <div className="min-w-0">
        <div className="font-sans text-xs font-black tracking-normal text-[var(--pos-text-primary)]">
          {item.title}
        </div>
        <p className="mt-1 font-sans text-sm leading-relaxed text-[var(--pos-text-secondary)]">
          {item.message}
        </p>
      </div>
      {action ? <div className="mt-3 flex justify-end flex-wrap gap-2">{action}</div> : null}
      {(item.supportDetails || item.errorCode || item.createdAt || item.source) && (
        <div className="mt-3 flex flex-wrap gap-2 font-sans text-xs tracking-normal text-[var(--pos-text-muted)]">
          {item.source && <span>{infoCenterSourceLabel(messages, item.source)}</span>}
          {item.errorCode && <span>{item.errorCode}</span>}
          {item.createdAt && <span>{new Date(item.createdAt).toLocaleTimeString(intlLocale(locale))}</span>}
          {item.supportDetails && <span>{item.supportDetails}</span>}
        </div>
      )}
    </article>
  );
}

/** Machine source сохраняется в audit; оператор видит название раздела текущей локали. */
export function infoCenterSourceLabel(messages: Messages, source: string): string {
  if (source.startsWith('settings.print')) return messages.settings.tabs.printRouting;
  if (source.startsWith('settings.adapters')) return messages.settings.tabs.adapters;
  const labels: Record<string, string> = {
    waiter: messages.waiter.title,
    order: messages.sections.order,
    settings: messages.settings.title,
    reports: messages.sections.reports,
    kitchen: messages.kitchen.title,
    payment: messages.sections.cash,
    connections: messages.connections.title,
    'mobile-access': messages.connections.title,
    info_center: messages.infoCenter.title,
  };
  const section = source.split('.')[0];
  return Object.hasOwn(labels, section) ? labels[section] : messages.modes.pos;
}

function infoCenterLevelClasses(level: InfoCenterLevel) {
  if (level === 'danger') return 'border-[var(--pos-status-danger)]';
  if (level === 'warning') return 'border-[var(--pos-status-warning)]';
  if (level === 'success') return 'border-[var(--pos-status-success)]';
  return 'border-[var(--pos-border)]';
}

// Wrap in Auth Lock logic
function POSAppShell() {
  const { currentOperator, actorScopeReady, entitlements, entitlementsReady, isPinLocked } = useAuth();
  const { currencySettings } = useReference();
  const { isEdgePaired } = useTerminal();
  const appSurface = getAppSurface();
  
  if (!isEdgePaired) {
    return null;
  }
  
  if (isPinLocked) {
    return <PinLogin />;
  }

  if (actorScopeReady === false) return null;

  // Нелицензированный waiter не открывает личную смену: сначала fail-closed
  // entitlement state, затем shift gate только для реально доступного runtime.
  if (appSurface === 'waiter' && (!entitlementsReady || !hasEntitlement(entitlements, 'waiter-space'))) {
    return null;
  }

  if (!currencySettings.code) {
    return <CurrencyProfileGate />;
  }

  if (!currentOperator) {
    return <EmployeeShiftGate />;
  }

  if (appSurface === 'waiter' && !currentOperator.permissions.includes(permissions.ORDER_VIEW)) return null;

  return <POSAppShellContent />;
}

function CurrencyProfileGate() {
  const { logout } = useAuth();
  const { refreshCurrency } = useReference();
  const { appVersion } = useTerminal();
  const { syncStatus } = useExchange();
  const { t } = useI18n();
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshCurrency();
    setRefreshing(false);
  };

  return (
    <div className="pos-shell flex flex-col overflow-hidden bg-[var(--pos-bg)] text-[var(--pos-text-primary)]">
      <header className="min-h-16 border-b border-[var(--pos-border)] bg-[var(--pos-surface)] px-4 flex items-center justify-between shrink-0">
        <h1 className="text-sm md:text-lg font-sans font-semibold tracking-normal text-[var(--pos-text-secondary)]">
          <PliceWordmark className="text-xl" />
        </h1>
        <div className="flex items-center gap-3"><TerminalPreferences /><span className="hidden sm:block text-xs text-[var(--pos-text-muted)]">
          {syncStatus === 'online' ? t('modes.connectionOnline') : t('modes.connectionOffline')}</span>
        </div>
      </header>
      <main className="flex-1 min-h-0 overflow-y-auto flex p-5">
        <section className="m-auto w-full max-w-lg rounded-[var(--pos-radius-panel)] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-6 md:p-8 space-y-6">
          <PosBanner type="danger" message={t('errors.currencyProfileMissing')} />
          <p className="text-sm md:text-base leading-relaxed text-[var(--pos-text-secondary)]">
            {t('auth.currencyProfileRequired')}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
            <PosButton
              id="currency-profile-refresh-btn"
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => void handleRefresh()}
              disabled={refreshing}
              icon={<RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`.trim()} />}
            >
              {refreshing ? t('common.loading') : t('common.refresh')}
            </PosButton>
            <PosButton
              id="currency-profile-lock-btn"
              variant="secondary"
              size="lg"
              onClick={() => void logout()}
              disabled={refreshing}
              icon={<Lock className="w-5 h-5" />}
            >
              {t('auth.logout')}
            </PosButton>
          </div>
        </section>
      </main>
      <footer className="h-10 border-t border-[var(--pos-border)] bg-[var(--pos-surface)] px-4 flex items-center justify-end font-sans text-xs tracking-normal text-[var(--pos-text-muted)] shrink-0">
        {t('modes.edgeDbVersion')}: {appVersion}
      </footer>
    </div>
  );
}

function EmployeeShiftGate() {
  const { logout } = useAuth();
  const { openEmployeeShift } = useStaff();
  const { appVersion } = useTerminal();
  const { syncStatus } = useExchange();
  const { t } = useI18n();
  const [opening, setOpening] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const handleOpenShift = async () => {
    setOpening(true);
    setError('');
    const result = await openEmployeeShift();
    if (!result.success) {
      setError(result.errorKey || t('auth.openShiftFailed'));
    }
    setOpening(false);
  };

  return (
    <div className="pos-shell flex flex-col overflow-hidden bg-[var(--pos-bg)] text-[var(--pos-text-primary)]">
      <header className="min-h-16 border-b border-[var(--pos-border)] bg-[var(--pos-surface)] px-4 flex items-center justify-between shrink-0">
        <h1 className="text-sm md:text-lg font-sans font-semibold tracking-normal text-[var(--pos-text-secondary)]">
          <PliceWordmark className="text-xl" />
        </h1>
        <div className="flex items-center gap-3"><TerminalPreferences /><span className="hidden sm:block text-xs text-[var(--pos-text-muted)]">
          {syncStatus === 'online' ? t('modes.connectionOnline') : t('modes.connectionOffline')}</span>
        </div>
      </header>
      <main className="flex-1 min-h-0 overflow-y-auto flex p-5">
        <section className="m-auto w-full max-w-lg rounded-[var(--pos-radius-panel)] border border-[var(--pos-border)] bg-[var(--pos-surface)] p-6 md:p-8 space-y-6">
          <div className="space-y-2">
            <div className="w-12 h-12 border border-[var(--pos-border)] bg-[var(--pos-surface-raised)] flex items-center justify-center text-[var(--pos-action-primary)]">
              <UserCheck className="w-6 h-6" />
            </div>
            <h2 className="font-sans text-base md:text-xl font-bold tracking-normal text-[var(--pos-text-primary)]">
              {t('auth.openShiftTitle')}
            </h2>
            <p className="text-sm md:text-base leading-relaxed text-[var(--pos-text-secondary)]">
              {t('auth.openShiftCopy')}
            </p>
          </div>
          {error && <PosBanner type="danger" message={error} />}
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
            <PosButton
              id="employee-shift-gate-open-btn"
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => void handleOpenShift()}
              disabled={opening}
              icon={<UserCheck className="w-5 h-5" />}
            >
              {opening ? t('auth.openShiftOpening') : t('auth.openShiftAction')}
            </PosButton>
            <PosButton
              id="employee-shift-gate-lock-btn"
              variant="secondary"
              size="lg"
              onClick={() => void logout()}
              disabled={opening}
              icon={<Lock className="w-5 h-5" />}
            >
              {t('auth.logout')}
            </PosButton>
          </div>
        </section>
      </main>
      <footer className="h-10 border-t border-[var(--pos-border)] bg-[var(--pos-surface)] px-4 flex items-center justify-end font-sans text-xs tracking-normal text-[var(--pos-text-muted)] shrink-0">
        {t('modes.edgeDbVersion')}: {appVersion}
      </footer>
    </div>
  );
}

export default function App() {
  useEffect(() => {
    window.addEventListener('pointerdown', unlockDeliveryAudio);
    window.addEventListener('keydown', unlockDeliveryAudio);
    return () => { window.removeEventListener('pointerdown', unlockDeliveryAudio); window.removeEventListener('keydown', unlockDeliveryAudio); };
  }, []);
  return (
    <I18nProvider>
      <TouchKeyboardProvider>
        <InfoCenterProvider>
          <POSFeatureProviders>
            <POSAppShell />
          </POSFeatureProviders>
        </InfoCenterProvider>
        <TouchKeyboardPanel />
      </TouchKeyboardProvider>
    </I18nProvider>
  );
}

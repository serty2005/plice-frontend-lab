/** en — эталонная локаль: её структура задаёт обязательный набор ключей для ru и id (см. types.ts). */
export const en = {
  monitoring: {
    title: 'Monitoring', hint: 'Stored incident receipts for managed deployments, not a live alert feed.',
    coverageUnknown: 'Current monitoring coverage is unknown.',
    loading: 'Loading stored incident receipts…', unavailable: 'Stored incident receipts are unavailable.',
    empty: 'No stored incident receipts on this page. This does not confirm healthy systems.',
    pages: 'Incident pages', table: 'Stored incident receipts',
    columns: { binding: 'Organization / Deployment', state: 'Stored state', severity: 'Severity', opened: 'Opened at', resolved: 'Resolved at', recorded: 'Recorded by CP', updated: 'Last stored update' },
    states: { open: 'Recorded as open', resolved: 'Recorded as resolved' },
    severity: { info: 'Info', warning: 'Warning', critical: 'Critical' },
  },
  operationsFeed: {
    snapshot: 'Page {page} · Read {time}',
  },
  platformOverview: {
    title: 'Platform overview', lead: 'Customer and infrastructure inventory. Availability requires separate evidence.',
    refresh: 'Refresh', loading: 'Loading platform inventory…', unavailable: 'Platform inventory is unavailable. No health status is confirmed.',
    observedAt: 'Observed {time}', stale: 'Snapshot is stale. Refresh before making decisions.', inventoryOnly: 'Inventory snapshot, not a health check',
    organizations: 'Active organizations', organizationStates: 'Suspended: {suspended} · Archived: {archived}', openClients: 'Open clients',
    hosts: 'Hosts in service', freshAgents: 'Fresh agent receipts: {count} · Retired: {retired}', openHosts: 'Open infrastructure',
    clouds: 'Active Cloud deployments', cloudStates: 'Maintenance: {maintenance} · Fresh current-generation observations: {fresh}',
    coverageTitle: 'Evidence coverage', coverageHint: 'These sources are not connected to this overview yet. Missing data does not mean healthy or zero problems.',
    unknown: 'Unknown', operationCounts: 'Operations: queued {queued}, running {running}, blocked {blocked}. Retained failed history: {failed}.',
    coverage: { runtime_health: 'Cloud and host availability', backups: 'Verified backups and recovery', releases: 'Product / Platform Stable and builds', test_environments: 'Internal test environments', monitoring: 'Infrastructure incidents' },
  },
  platformRegistry: {
    lead: 'Customer organizations and access to their servers.', filters: 'Organization status', empty: 'No organizations match this filter.', back: 'All organizations',
    controls: 'Organization filters', search: 'Name or organization code', find: 'Search', sort: 'Sort by', created: 'Creation date', order: 'Order', ascending: 'Ascending', descending: 'Descending',
    pageSummary: 'Page {page} · Showing {count} of {total} matching organizations', pages: 'Organization pages', previous: 'Previous', next: 'Next',
    readError: 'The page is unavailable or its cursor has expired. Refresh to return to the first page.',
  },
  app: {
    productName: 'Plice',
  },
  nav: {
    mobileLabel: 'Mobile navigation',
    skipContent: 'Skip to content',
    organizations: 'Organizations',
    managementGroup: 'Platform tools',
    platformGroup: 'Platform',
    landmarkLabel: 'Primary',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
  },
  shell: {
    language: 'Interface language',
    languages: { ru: 'Русский', en: 'English', id: 'Bahasa Indonesia' },
    profile: 'Profile',
    modeTitle: 'Platform mode',
    modeText: 'You are acting on behalf of the platform. Data of all organizations is visible; actions are recorded in the audit log.',
  },
  session: {
    loading: 'Checking your session…',
    unavailable: 'The session service is unavailable. Try again shortly.',
    verified: 'Verified',
    notVerified: 'Not verified',
  },
  organizations: {
    registry: 'Organizations',
    loading: 'Loading organizations…',
    name: 'Organization name',
  },
  organizationStatuses: { active: 'Active', suspended: 'Suspended', archived: 'Archived' },
  servers: {
    filterAll: 'All',
  },
  implementation: {
    reload: 'Refresh',
  },
};

export const scenarios = {
  normal: 'Normal',
  slow: 'Slow API',
  timeout: 'Timeout',
  'server-error': 'Server error',
  unavailable: 'Service unavailable',
  forbidden: 'Forbidden',
  conflict: 'Conflict',
  validation: 'Validation error',
  empty: 'Empty state',
  partial: 'Partial data',
  large: 'Large dataset',
  'out-of-order': 'Out-of-order responses',
  offline: 'Offline',
  reconnect: 'Reconnect',
  background: 'Background events',
  burst: 'Burst events',
} as const;

export const datasets = {
  minimal: 'Minimal',
  standard: 'Standard',
  large: 'Large',
  stress: 'Stress',
  'catalog-10k': 'Catalog · 10,000 items',
  'inventory-xl': 'Inventory documents · stress',
  'floor-plan': 'Floor plans',
  'platform-xl': 'Platform XL',
  'platform-operations': 'Platform operations',
  'platform-deployment': 'Platform deployment detail',
  'platform-licenses': 'Platform license requests queue',
  edge: 'Edge cases',
  partial: 'Partial coverage',
  'open-orders': 'Open orders across halls',
} as const;

export const sizes = {
  full: { title: 'Full width' },
  terminal: { title: 'Terminal · 1024 × 768', width: 1024, height: 768 },
  phone: { title: 'Phone · 360 × 640', width: 360, height: 640 },
  tablet: { title: 'Tablet · 800 × 600', width: 800, height: 600 },
  touch: { title: 'Touch · 1280 × 800', width: 1280, height: 800 },
} as const;

// ─── All API endpoint paths ───────────────────────────────────────────────────

export const ENDPOINTS = {
  // Auth
  AUTH: {
    LOGIN: '/auth/login',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    VERIFY: '/auth/verify',
  },

  // Tenant
  TENANT: {
    ME: '/tenants/me',
    BY_ID: (id: string) => `/tenants/${id}`,
    UPDATE_SETTINGS: (id: string) => `/tenants/${id}/settings`,
  },

  // Branches
  BRANCHES: {
    LIST: '/branches',
    CREATE: '/branches',
    BY_ID: (id: string) => `/branches/${id}`,
    UPDATE: (id: string) => `/branches/${id}`,
    REGISTERS: (id: string) => `/branches/${id}/registers`,
  },

  // Orders (Sales Service)
  ORDERS: {
    LIST: '/orders',
    CREATE: '/orders',
    BY_ID: (id: string) => `/orders/${id}`,
    REFUND: (id: string) => `/orders/${id}/refund`,
  },

  // Shifts (Sales Service)
  SHIFTS: {
    LIST: '/shifts',
    CREATE: '/shifts',
    ACTIVE: '/shifts/active',
    CLOSE: (id: string) => `/shifts/${id}/close`,
  },

  // Products (Inventory Service)
  PRODUCTS: {
    LIST: '/products',
    CREATE: '/products',
    BY_ID: (id: string) => `/products/${id}`,
    UPDATE: (id: string) => `/products/${id}`,
  },

  // Stock (Inventory Service)
  STOCK: {
    BALANCES: '/stock/balances',
    BALANCE_BY_ID: (branchId: string, productId: string) =>
      `/stock/balances/${branchId}/${productId}`,
    ADJUST: '/stock/adjustments',
    RECALCULATE: '/stock/recalculate',
  },

  // Billing
  BILLING: {
    SUBSCRIPTION: '/billing/subscription',
    PLANS: '/billing/plans',
    UPDATE_SUBSCRIPTION: '/billing/subscription',
  },

  // Analytics
  ANALYTICS: {
    DASHBOARD_OVERVIEW: '/reports/dashboard/overview',
    SALES_SUMMARY: '/reports/sales/summary',
    SALES_BY_BRANCH: '/reports/sales/by-branch',
  },

  // AI
  AI: {
    CHAT: '/ai/chat',
    CHAT_STREAM: '/ai/chat/stream',
    SESSIONS: '/ai/chat/sessions',
    DELETE_SESSION: (id: string) => `/ai/chat/sessions/${id}`,
    JOBS: '/ai/jobs',
    JOB_BY_ID: (id: string) => `/ai/jobs/${id}`,
    CANCEL_JOB: (id: string) => `/ai/jobs/${id}`,
    USAGE: '/ai/usage',
    UPDATE_BUDGET: '/ai/usage/budgets',
    AUDIT: '/ai/audit',
  },

  // Offline Sync
  SYNC: {
    BOOTSTRAP: '/sync/bootstrap',
    PUSH: '/sync/push',
    PULL: '/sync/pull',
  },
} as const;

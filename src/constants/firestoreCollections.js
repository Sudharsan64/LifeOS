// src/constants/firestoreCollections.js
// Single source of truth for Firestore collection names, matching the
// data model defined in the project spec. Used by every service in
// src/services/firebase/ so collection names never drift out of sync.

export const COLLECTIONS = {
  USERS: 'users',
  HEALTH: 'health',
  HEALTH_RECORDS: 'health_records',
  MEDICINES: 'medicines',
  APPOINTMENTS: 'appointments',
  DIET_PLANS: 'diet_plans',
  WORKOUTS: 'workouts',
  STOCKS: 'stocks',
  PORTFOLIO: 'portfolio',
  MUTUAL_FUNDS: 'mutual_funds',
  CRYPTO: 'crypto',
  EXPENSES: 'expenses',
  BUDGETS: 'budgets',
  INSURANCE: 'insurance',
  LOANS: 'loans',
  TAX: 'tax',
  RELATIONSHIP: 'relationship',
  PARTNER: 'partner',
  EVENTS: 'events',
  MEMORIES: 'memories',
  NOTIFICATIONS: 'notifications',
  CHAT_HISTORY: 'chat_history',
  SETTINGS: 'settings',
};

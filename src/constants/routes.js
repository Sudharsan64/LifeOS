// src/constants/routes.js
// Central registry of every navigation route name in the app.
// Import these instead of typing raw strings so typos become build errors, not runtime bugs.

export const ROUTES = {
  // Root stack
  SPLASH: 'Splash',
  ONBOARDING: 'Onboarding',
  AUTH_STACK: 'AuthStack',
  MAIN_TABS: 'MainTabs',

  // Auth stack
  LOGIN: 'Login',
  REGISTER: 'Register',
  FORGOT_PASSWORD: 'ForgotPassword',
  OTP_VERIFY: 'OtpVerify',

  // Bottom tabs
  TAB_DASHBOARD: 'DashboardTab',
  TAB_HEALTH: 'HealthTab',
  TAB_WEALTH: 'WealthTab',
  TAB_RELATIONSHIP: 'RelationshipTab',
  TAB_AI: 'AITab',
  TAB_PROFILE: 'ProfileTab',

  // Health stack
  HEALTH_DASHBOARD: 'HealthDashboard',
  HEALTH_RECORDS: 'HealthRecords',
  MEDICINE_REMINDER: 'MedicineReminder',
  DOCTOR_APPOINTMENTS: 'DoctorAppointments',
  DIET_PLANNER: 'DietPlanner',
  WORKOUT_PLANNER: 'WorkoutPlanner',
  HEALTH_ANALYTICS: 'HealthAnalytics',

  // Wealth stack
  WEALTH_DASHBOARD: 'WealthDashboard',
  STOCK_PORTFOLIO: 'StockPortfolio',
  MUTUAL_FUNDS: 'MutualFunds',
  GOLD_SILVER: 'GoldSilver',
  CRYPTO: 'Crypto',
  EXPENSE_TRACKER: 'ExpenseTracker',
  INSURANCE: 'Insurance',
  LOAN_MANAGER: 'LoanManager',
  TAX_CALCULATOR: 'TaxCalculator',

  // Relationship stack
  RELATIONSHIP_DASHBOARD: 'RelationshipDashboard',
  PARTNER_PROFILE: 'PartnerProfile',
  IMPORTANT_DATES: 'ImportantDates',
  MEMORY_ALBUM: 'MemoryAlbum',
  GIFT_PLANNER: 'GiftPlanner',
  DATE_PLANNER: 'DatePlanner',

  // AI
  AI_CHAT: 'AIChat',

  // Profile
  PROFILE_HOME: 'ProfileHome',
  EDIT_PROFILE: 'EditProfile',
  SETTINGS: 'Settings',
};

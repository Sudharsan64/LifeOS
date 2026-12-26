import auth from './slices/authSlice';
import health from './slices/healthSlice';
import wealth from './slices/wealthSlice';
import relationship from './slices/relationshipSlice';

export function normalizeRecords(data) {
  const records = {};
  for (const [key, reducer] of Object.entries({ health, wealth, relationship })) {
    const defaults = reducer(undefined, { type: 'init' });
    const saved = data[key];
    records[key] = { ...defaults, ...saved, loading: false };
    if (defaults.dashboard) records[key].dashboard = { ...defaults.dashboard, ...saved?.dashboard };
  }
  return records;
}

export async function migrate(state) {
  if (!state) return state;
  const defaults = auth(undefined, { type: 'init' });

  return {
    ...state,
    ...normalizeRecords(state),
    auth: {
      ...defaults,
      ...state.auth,

      preferences: { ...defaults.preferences, ...state.auth?.preferences },
      authLoading: true,
      isAuthenticated: false,
    },
  };
}

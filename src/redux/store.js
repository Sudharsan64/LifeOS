// src/redux/store.js
import { configureStore, combineReducers } from '@reduxjs/toolkit';
import { storage, reportWriteFailure } from '../services/vault';
import {
  persistStore,
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from 'redux-persist';

import {project} from '../services/firebase/client';
import { migrate, normalizeRecords } from './migrate';
import authReducer from './slices/authSlice';
import themeReducer from './slices/themeSlice';
import healthReducer from './slices/healthSlice';
import wealthReducer from './slices/wealthSlice';
import relationshipReducer from './slices/relationshipSlice';

const combined = combineReducers({
  auth: authReducer,
  theme: themeReducer,
  health: healthReducer,
  wealth: wealthReducer,
  relationship: relationshipReducer,
});

const rootReducer = (state, action) => {
  if(action.type==='auth/setUser' && (!action.payload||action.payload.uid!==state?.auth.user?.uid)){
   state={auth:state?.auth,theme:state?.theme};
  }
  if(action.type==='cloud/apply'&&action.uid===state.auth.user?.uid){
    state={...state,...normalizeRecords({...state,...action.records})};
  }
  if (action.type === 'workspace/restore') {
    const { health, wealth, relationship } = normalizeRecords(action.payload);
    return combined({ ...state, health, wealth, relationship }, action);
  }
  return combined(state, action);
};
const persistConfig = {
  key: 'lifeos_cloud_'+project,
  storage,
  timeout: 0,
  writeFailHandler: reportWriteFailure,
  migrate,
  // Local-first records remain available offline. Sensitive provider tokens
  // still belong in encrypted storage, not in this Redux persistence layer.
  whitelist: ['theme','auth'],
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  devTools: false,
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

export const persistor = persistStore(store, { manualPersist: true });

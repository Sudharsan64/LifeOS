// src/redux/slices/themeSlice.js
// Note: visual theming (colors) is handled by src/theme/ThemeProvider.js
// (React Context, since it needs to read Appearance + re-render fast).
// This slice just tracks the user's saved preference for other consumers
// (e.g. settings screen showing "Dark Mode: On") and for redux-persist.
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  mode: 'system', // 'light' | 'dark' | 'system'
};

const themeSlice = createSlice({
  name: 'theme',
  initialState,
  reducers: {
    setThemeMode(state, action) {
      state.mode = action.payload;
    },
  },
});

export const { setThemeMode } = themeSlice.actions;
export default themeSlice.reducer;

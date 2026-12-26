// src/redux/slices/wealthSlice.js
import { dayKey } from '../../services/calendar';
import { createSlice, nanoid } from '@reduxjs/toolkit';

const initialState = {
  dashboard: {
    netWorth: null,
    monthlyIncome: null,
    monthlyExpense: null,
    savings: null,
  },
  transactions: [],
  monthlyBudget: 0,
  savingsGoal: 0,
  hasInitialized: false,
  loading: false,
  error: null,
};

const wealthSlice = createSlice({
  name: 'wealth',
  initialState,
  reducers: {
    startMonth(state, { payload: month }) {
      if (state.month && state.month !== month) {
        state.history = [{ month: state.month, ...state.dashboard }, ...(state.history || [])].slice(
          0,
          24,
        );
        state.dashboard.monthlyExpense = 0;
        state.dashboard.monthlyIncome = 0;
      }
      if (!state.month) {
        state.transactions.forEach((item) => {
          if (!item.month)
            item.month = item.createdAt ? dayKey(new Date(item.createdAt)).slice(0, 7) : month;
        });
      }
      state.month = month;
    },
    setWealthDashboard(state, action) {
      state.dashboard = { ...state.dashboard, ...action.payload };
      state.hasInitialized = true;
    },
    updateWealthSnapshot(state, action) {
      state.dashboard = { ...state.dashboard, ...action.payload };
      state.hasInitialized = true;
    },
    addTransaction(state, action) {
      const transaction = {
        id: `transaction-${nanoid()}`,
        createdAt: new Date().toISOString(),
        ...action.payload,
      };
      const amount = Number(transaction.amount) || 0;
      if (!Number.isFinite(amount) || amount <= 0 || !['expense', 'income'].includes(transaction.type))
        return;
      transaction.month = state.month;
      state.transactions.unshift({ ...transaction, amount });
      if (transaction.type === 'income') {
        state.dashboard.monthlyIncome = (Number(state.dashboard.monthlyIncome) || 0) + amount;
        state.dashboard.savings = (Number(state.dashboard.savings) || 0) + amount;
        state.dashboard.netWorth = (Number(state.dashboard.netWorth) || 0) + amount;
      } else {
        state.dashboard.monthlyExpense = (Number(state.dashboard.monthlyExpense) || 0) + amount;
        state.dashboard.savings = (Number(state.dashboard.savings) || 0) - amount;
        state.dashboard.netWorth = (Number(state.dashboard.netWorth) || 0) - amount;
      }
      state.hasInitialized = true;
    },
    removeTransaction(state, action) {
      const transaction = state.transactions.find((item) => item.id === action.payload);
      if (!transaction) return;
      const amount = Number(transaction.amount) || 0;
      if (transaction.type === 'income') {
        if (transaction.month === state.month)
          state.dashboard.monthlyIncome = Math.max(
            0,
            (Number(state.dashboard.monthlyIncome) || 0) - amount,
          );
        state.dashboard.savings = (Number(state.dashboard.savings) || 0) - amount;
        state.dashboard.netWorth = (Number(state.dashboard.netWorth) || 0) - amount;
      } else {
        if (transaction.month === state.month)
          state.dashboard.monthlyExpense = Math.max(
            0,
            (Number(state.dashboard.monthlyExpense) || 0) - amount,
          );
        state.dashboard.savings = (Number(state.dashboard.savings) || 0) + amount;
        state.dashboard.netWorth = (Number(state.dashboard.netWorth) || 0) + amount;
      }
      state.transactions = state.transactions.filter((item) => item.id !== action.payload);
    },
    setMonthlyBudget(state, action) {
      state.monthlyBudget = Number(action.payload) || 0;
      state.hasInitialized = true;
    },
    setSavingsGoal(state, action) {
      state.savingsGoal = Number(action.payload) || 0;
      state.hasInitialized = true;
    },
    setWealthLoading(state, action) {
      state.loading = action.payload;
    },
  },
});

export const {
  startMonth,
  setWealthDashboard,
  updateWealthSnapshot,
  addTransaction,
  removeTransaction,
  setMonthlyBudget,
  setSavingsGoal,
  setWealthLoading,
} = wealthSlice.actions;
export default wealthSlice.reducer;

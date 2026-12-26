// src/redux/slices/healthSlice.js
import { createSlice, nanoid } from '@reduxjs/toolkit';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const localDateKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const ensureMedicineSessions = (medicine) => {
  if (!medicine.sessions?.length) {
    medicine.sessions = [
      {
        id: medicine.id,
        time: medicine.time || '08:00',
        takenAt: medicine.taken ? new Date().toISOString() : null,
        takenOn: medicine.taken ? localDateKey() : null,
        proof: null,
      },
    ];
  }
  return medicine.sessions;
};

// A lightweight, explainable score. It is intentionally an encouragement tool,
// not medical advice or a diagnostic result.
const calculateHealthScore = (dashboard) => {
  const water = clamp(((Number(dashboard.waterIntakeMl) || 0) / 2200) * 25, 0, 25);
  const steps = clamp(((Number(dashboard.steps) || 0) / 8000) * 25, 0, 25);
  const sleepHours = Number(dashboard.sleepHours) || 0;
  const sleep = sleepHours ? clamp(25 - Math.abs(sleepHours - 7.5) * 7, 0, 25) : 0;
  const bmi = Number(dashboard.bmi);
  const bmiScore = bmi ? clamp(25 - Math.max(0, Math.abs(bmi - 22) - 2) * 3, 0, 25) : 0;
  return Math.round(water + steps + sleep + bmiScore);
};

const initialState = {
  dashboard: {
    healthScore: null,
    bmi: null,
    weight: null,
    height: null,
    waterIntakeMl: 0,
    sleepHours: null,
    steps: 0,
  },
  medicines: [],
  appointments: [],
  hasInitialized: false,
  loading: false,
  error: null,
};

const healthSlice = createSlice({
  name: 'health',
  initialState,
  reducers: {
    startDay(state, { payload: today }) {
      if (state.day && state.day !== today) {
        state.history = [{ date: state.day, ...state.dashboard }, ...(state.history || [])].slice(0, 90);
        Object.assign(state.dashboard, {
          waterIntakeMl: 0,
          steps: 0,
          sleepHours: null,
          healthScore: null,
          stepSource: null,
          stepsSyncedAt: null,
        });
        state.medicines.forEach((m) => {
          m.taken = false;
          m.sessions?.forEach((session) => {
            session.proof = null;
          });
        });
      }
      state.day = today;
    },
    setHealthDashboard(state, action) {
      state.dashboard = { ...state.dashboard, ...action.payload };
      state.hasInitialized = true;
    },
    updateHealthMetrics(state, action) {
      state.dashboard = { ...state.dashboard, ...action.payload };
      state.dashboard.healthScore = calculateHealthScore(state.dashboard);
      state.hasInitialized = true;
    },
    addWater(state, action) {
      state.dashboard.waterIntakeMl =
        (Number(state.dashboard.waterIntakeMl) || 0) + (action.payload || 250);
      state.dashboard.healthScore = calculateHealthScore(state.dashboard);
      state.hasInitialized = true;
    },
    addMedicine(state, action) {
      const medicineId = `medicine-${nanoid()}`;
      state.medicines.unshift({
        id: medicineId,
        name: action.payload.name,
        time: action.payload.sessions.map((session) => session.time).join(', '),
        taken: false,
        sessions: action.payload.sessions.map((session, index) => ({
          id: `${medicineId}-dose-${index}`,
          time: session.time,
          takenAt: null,
          takenOn: null,
          proof: null,
        })),
      });
      state.hasInitialized = true;
    },
    toggleMedicineTaken(state, action) {
      const { medicineId, sessionId } =
        typeof action.payload === 'string'
          ? { medicineId: action.payload, sessionId: null }
          : action.payload;
      const medicine = state.medicines.find((item) => item.id === medicineId);
      if (!medicine) return;

      if (!sessionId) {
        medicine.taken = !medicine.taken;
        medicine.takenAt = medicine.taken ? new Date().toISOString() : null;
        return;
      }

      const session = ensureMedicineSessions(medicine).find((item) => item.id === sessionId);
      if (session) {
        const takenToday = session.takenOn === localDateKey();
        session.takenAt = takenToday ? null : new Date().toISOString();
        session.takenOn = takenToday ? null : localDateKey();
      }
    },
    setMedicineProof(state, action) {
      const medicine = state.medicines.find((item) => item.id === action.payload.medicineId);
      const session =
        medicine &&
        ensureMedicineSessions(medicine).find((item) => item.id === action.payload.sessionId);
      if (session) session.proof = action.payload.proof;
    },
    removeMedicine(state, action) {
      state.medicines = state.medicines.filter((item) => item.id !== action.payload);
    },
    addAppointment(state, action) {
      state.appointments.unshift({ id: `appointment-${nanoid()}`, ...action.payload });
      state.hasInitialized = true;
    },
    removeAppointment(state, action) {
      state.appointments = state.appointments.filter((item) => item.id !== action.payload);
    },
    setHealthLoading(state, action) {
      state.loading = action.payload;
    },
  },
});

export const {
  startDay,
  setHealthDashboard,
  updateHealthMetrics,
  addWater,
  addMedicine,
  toggleMedicineTaken,
  setMedicineProof,
  removeMedicine,
  addAppointment,
  removeAppointment,
  setHealthLoading,
} = healthSlice.actions;
export default healthSlice.reducer;

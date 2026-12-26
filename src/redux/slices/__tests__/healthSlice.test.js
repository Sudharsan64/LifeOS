import reducer, {
  addMedicine,
  setMedicineProof,
  toggleMedicineTaken,
  updateHealthMetrics,
} from '../healthSlice';

describe('health activity tracking', () => {
  it('recalculates the health score when steps and BMI change', () => {
    const state = reducer(
      undefined,
      updateHealthMetrics({
        waterIntakeMl: 2200,
        steps: 8000,
        sleepHours: 7.5,
        bmi: 22,
      }),
    );

    expect(state.dashboard.healthScore).toBe(100);
  });

  it('tracks medicine doses and photo proof per daily session', () => {
    let state = reducer(
      undefined,
      addMedicine({
        name: 'Vitamin D',
        sessions: [{ time: '08:00' }, { time: '20:00' }],
      }),
    );
    const medicine = state.medicines[0];
    const morning = medicine.sessions[0];

    state = reducer(
      state,
      setMedicineProof({
        medicineId: medicine.id,
        sessionId: morning.id,
        proof: { uri: 'file:///dose.jpg', fileName: 'dose.jpg' },
      }),
    );
    state = reducer(state, toggleMedicineTaken({ medicineId: medicine.id, sessionId: morning.id }));

    expect(state.medicines[0].sessions[0].proof.uri).toBe('file:///dose.jpg');
    expect(state.medicines[0].sessions[0].takenOn).toBeTruthy();
    expect(state.medicines[0].sessions[1].takenOn).toBeNull();
  });
});

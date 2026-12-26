import reducer, {
  addTransaction,
  removeTransaction,
  setWealthDashboard,
} from '../wealthSlice';

describe('wealth transactions', () => {
  it('updates net worth and reverses the change when a transaction is removed', () => {
    let state = reducer(undefined, setWealthDashboard({
      netWorth: 1000,
      monthlyIncome: 100,
      monthlyExpense: 50,
      savings: 500,
    }));

    state = reducer(state, addTransaction({ type: 'income', amount: 200, category: 'Salary' }));
    expect(state.dashboard).toMatchObject({
      netWorth: 1200,
      monthlyIncome: 300,
      savings: 700,
    });
    const incomeId = state.transactions[0].id;

    state = reducer(state, addTransaction({ type: 'expense', amount: 75, category: 'Food' }));
    expect(state.dashboard).toMatchObject({
      netWorth: 1125,
      monthlyExpense: 125,
      savings: 625,
    });
    const expenseId = state.transactions[0].id;

    state = reducer(state, removeTransaction(incomeId));
    expect(state.dashboard).toMatchObject({ netWorth: 925, monthlyIncome: 100, savings: 425 });
    state = reducer(state, removeTransaction(expenseId));
    expect(state.dashboard).toMatchObject({
      netWorth: 1000,
      monthlyIncome: 100,
      monthlyExpense: 50,
      savings: 500,
    });
  });
});

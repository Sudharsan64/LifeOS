import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from 'react-native-vector-icons/Feather';
import { useTheme } from '../../theme/ThemeProvider';
import { AppModal, Button, Card, Input } from '../../components/common';
import { spacing, radius } from '../../theme/spacing';
import {
  addTransaction,
  removeTransaction,
  setMonthlyBudget,
  setSavingsGoal,
  updateWealthSnapshot,
} from '../../redux/slices/wealthSlice';

const METRICS = [
  { key: 'netWorth', label: 'Net worth', icon: 'pie-chart' },
  { key: 'monthlyIncome', label: 'Monthly income', icon: 'arrow-down-left' },
  { key: 'monthlyExpense', label: 'Monthly spend', icon: 'arrow-up-right' },
  { key: 'savings', label: 'Savings', icon: 'shield' },
];

const readAmount = (value) => {
  if (String(value).trim() === '') return undefined;
  if (!/^-?(?:\d+|\d{1,3}(?:,\d{2,3})*,\d{3})(?:\.\d{1,2})?$/.test(String(value).trim()))
    return undefined;
  const amount = Number(String(value).replace(/[₹,\s]/g, ''));
  return Number.isFinite(amount) && Math.abs(amount) < 1e12 ? amount : undefined;
};

const WealthDashboardScreen = ({ navigation, route }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const hidden = useSelector((s) => s.auth.preferences.privateMode);
  const formatCurrency = (n) =>
    hidden ? '••••••' : '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const editTotals = (fn) =>
    hidden
      ? Alert.alert('Private mode', 'Turn off private mode in Profile or Home to edit saved totals.')
      : fn();
  const dispatch = useDispatch();
  const {
    dashboard,
    transactions = [],
    monthlyBudget = 0,
    savingsGoal = 0,
  } = useSelector((state) => state.wealth);
  const [modal, setModal] = useState(null);
  const history = useSelector((s) => s.wealth.history);
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(6);
  const matches = transactions.filter((t) =>
    (t.category + ' ' + t.type).toLowerCase().includes(query.toLowerCase().trim()),
  );
  const [snapshotForm, setSnapshotForm] = useState({});
  const [transactionForm, setTransactionForm] = useState({ type: 'expense', amount: '', category: '' });
  const [planForm, setPlanForm] = useState({ budget: '', goal: '' });

  const budgetPercent = useMemo(
    () =>
      !hidden && monthlyBudget
        ? Math.round(((Number(dashboard.monthlyExpense) || 0) / monthlyBudget) * 100)
        : 0,
    [hidden, dashboard.monthlyExpense, monthlyBudget],
  );
  const goalPercent = useMemo(
    () =>
      !hidden && savingsGoal
        ? Math.min(100, Math.round(((Number(dashboard.savings) || 0) / savingsGoal) * 100))
        : 0,
    [hidden, dashboard.savings, savingsGoal],
  );

  const openSnapshot = () => {
    setSnapshotForm({
      netWorth: dashboard.netWorth == null ? '' : String(dashboard.netWorth),
      monthlyIncome: dashboard.monthlyIncome == null ? '' : String(dashboard.monthlyIncome),
      monthlyExpense: dashboard.monthlyExpense == null ? '' : String(dashboard.monthlyExpense),
      savings: dashboard.savings == null ? '' : String(dashboard.savings),
    });
    setModal('snapshot');
  };

  const saveSnapshot = () => {
    if (
      Object.entries(snapshotForm).some(
        ([key, v]) =>
          v.trim() && (readAmount(v) == null || (key.startsWith('monthly') && readAmount(v) < 0)),
      )
    )
      return Alert.alert(
        'Check your amounts',
        'Monthly values cannot be negative. Use up to two decimal places.',
      );
    const payload = Object.entries(snapshotForm).reduce((acc, [key, value]) => {
      const amount = readAmount(value);
      if (amount !== undefined) acc[key] = amount;
      return acc;
    }, {});
    dispatch(updateWealthSnapshot(payload));
    setModal(null);
  };

  const saveTransaction = () => {
    const amount = readAmount(transactionForm.amount);
    if (!(amount > 0) || !transactionForm.category.trim())
      return Alert.alert('Enter a positive amount', 'Use up to two decimal places.');
    dispatch(
      addTransaction({ type: transactionForm.type, amount, category: transactionForm.category.trim() }),
    );
    setTransactionForm({ type: 'expense', amount: '', category: '' });
    setModal(null);
  };

  const savePlan = () => {
    const budget = readAmount(planForm.budget);
    const goal = readAmount(planForm.goal);
    if (!(budget >= 0) || !(goal >= 0))
      return Alert.alert('Enter a non-negative budget and savings goal');
    if (budget !== undefined) dispatch(setMonthlyBudget(budget));
    if (goal !== undefined) dispatch(setSavingsGoal(goal));
    setModal(null);
  };

  React.useEffect(() => {
    if (route.params?.quick) {
      navigation.setParams({ quick: false });
      setTransactionForm({ type: 'expense', amount: '', category: '' });
      setModal('transaction');
    }
  }, [route.params?.quick, navigation]);

  const confirmRemoval = (action) =>
    Alert.alert('Remove this record?', 'This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => dispatch(action) },
    ]);
  return (
    <>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Wealth</Text>
            <Text style={styles.subtitle}>Make every rupee intentional.</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            style={styles.iconButton}
            onPress={() => editTotals(openSnapshot)}
            accessibilityLabel="Edit wealth snapshot"
          >
            <Icon name="edit-3" size={19} color={colors.primary} />
          </Pressable>
        </View>

        <View style={styles.grid}>
          {METRICS.map((metric) => (
            <Pressable
              accessibilityRole="button"
              key={metric.key}
              style={styles.tilePress}
              onPress={() => editTotals(openSnapshot)}
            >
              <Card style={styles.tile}>
                <Icon name={metric.icon} size={16} color={colors.accentWealth} />
                <Text style={styles.tileValue}>{formatCurrency(dashboard[metric.key])}</Text>
                <Text style={styles.tileLabel}>{metric.label}</Text>
              </Card>
            </Pressable>
          ))}
        </View>

        <View style={styles.actionRow}>
          <Button
            title="Add expense"
            icon={<Icon name="minus" size={16} color={colors.onPrimary} />}
            onPress={() => {
              setTransactionForm({ type: 'expense', amount: '', category: '' });
              setModal('transaction');
            }}
            style={styles.actionButton}
          />
          <Button
            title="Add income"
            variant="outline"
            icon={<Icon name="plus" size={16} color={colors.primary} />}
            onPress={() => {
              setTransactionForm({ type: 'income', amount: '', category: '' });
              setModal('transaction');
            }}
            style={styles.actionButton}
          />
        </View>

        <Card style={styles.planCard}>
          <View style={styles.planHeader}>
            <View>
              <View style={styles.titleWithIcon}>
                <View style={styles.sectionIcon}>
                  <Icon name="bar-chart-2" size={15} color={colors.accentWealth} />
                </View>
                <Text style={styles.sectionTitle}>Monthly budget</Text>
              </View>
              <Text style={styles.planText}>
                {formatCurrency(dashboard.monthlyExpense)} of {formatCurrency(monthlyBudget)}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              hitSlop={16}
              accessibilityLabel="Edit budget and savings goal"
              onPress={() =>
                editTotals(() => {
                  setPlanForm({ budget: String(monthlyBudget), goal: String(savingsGoal) });
                  setModal('plan');
                })
              }
            >
              <Icon name="sliders" size={18} color={colors.primary} />
            </Pressable>
          </View>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(100, budgetPercent)}%`,
                  backgroundColor: budgetPercent >= 100 ? colors.danger : colors.accentWealth,
                },
              ]}
            />
          </View>
          <Text style={styles.progressCaption}>
            {hidden
              ? 'Private mode'
              : monthlyBudget
                ? budgetPercent + '% of your planned spending used'
                : 'Set a budget'}
          </Text>
          <View style={styles.divider} />
          <View style={styles.planHeader}>
            <View>
              <View style={styles.titleWithIcon}>
                <View style={styles.sectionIcon}>
                  <Icon name="target" size={15} color={colors.accentWealth} />
                </View>
                <Text style={styles.sectionTitle}>Savings goal</Text>
              </View>
              <Text style={styles.planText}>
                {formatCurrency(dashboard.savings)} of {formatCurrency(savingsGoal)}
              </Text>
            </View>
            <Text style={styles.goalPercent}>{hidden ? '' : goalPercent + '%'}</Text>
          </View>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.max(0, goalPercent)}%`, backgroundColor: colors.success },
              ]}
            />
          </View>
        </Card>

        {history?.length > 0 && (
          <Button title="Monthly history" variant="ghost" onPress={() => setModal('history')} />
        )}
        <View style={styles.sectionHeader}>
          <View style={styles.titleWithIcon}>
            <View style={styles.sectionIcon}>
              <Icon name="list" size={15} color={colors.accentWealth} />
            </View>
            <Text style={styles.sectionTitle}>Recent activity</Text>
          </View>
          <Text style={styles.sectionCaption}>
            {transactions.length ? `${transactions.length} saved` : 'No entries yet'}
          </Text>
        </View>
        <Card padded={false} style={styles.listCard}>
          {(transactions.length > 6 || query) && (
            <View style={{ padding: 14 }}>
              <Input
                label="Search transactions"
                value={query}
                onChangeText={(text) => {
                  setQuery(text);
                  setLimit(6);
                }}
                placeholder="Category or type"
              />
            </View>
          )}
          {matches.length ? (
            matches.slice(0, limit).map((transaction, index) => (
              <View
                key={transaction.id}
                style={[
                  styles.transactionRow,
                  index < Math.min(matches.length, limit) - 1 && styles.rowBorder,
                ]}
              >
                <View
                  style={[
                    styles.transactionIcon,
                    {
                      backgroundColor:
                        transaction.type === 'income' ? `${colors.success}18` : `${colors.danger}18`,
                    },
                  ]}
                >
                  <Icon
                    name={transaction.type === 'income' ? 'arrow-down-left' : 'arrow-up-right'}
                    size={16}
                    color={transaction.type === 'income' ? colors.success : colors.danger}
                  />
                </View>
                <View style={styles.transactionBody}>
                  <Text style={styles.rowTitle}>{transaction.category}</Text>
                  <Text style={styles.rowDetail}>
                    {transaction.type === 'income' ? 'Income' : 'Expense'} ·{' '}
                    {new Date(transaction.createdAt).toLocaleDateString()}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.transactionAmount,
                    { color: transaction.type === 'income' ? colors.success : colors.textPrimary },
                  ]}
                >
                  {transaction.type === 'income' ? '+' : '−'}
                  {formatCurrency(transaction.amount)}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Remove transaction"
                  onPress={() => confirmRemoval(removeTransaction(transaction.id))}
                  hitSlop={14}
                >
                  <Icon name="x" size={17} color={colors.textMuted} />
                </Pressable>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>
              {transactions.length
                ? 'No matching entries'
                : 'Record income or spending to build a clear picture of your month.'}
            </Text>
          )}
          {matches.length > limit && (
            <Button
              title="Show more transactions"
              variant="ghost"
              onPress={() => setLimit(limit + 20)}
            />
          )}
        </Card>
      </ScrollView>

      <AppModal visible={modal === 'history'} title="Monthly history" onClose={() => setModal(null)}>
        {history?.map((entry) => (
          <View key={entry.month} style={{ paddingVertical: 12 }}>
            <Text style={styles.rowTitle}>{entry.month}</Text>
            <Text style={styles.rowDetail}>
              Income {formatCurrency(entry.monthlyIncome)} · Spending{' '}
              {formatCurrency(entry.monthlyExpense)}
            </Text>
          </View>
        ))}
      </AppModal>
      <AppModal
        visible={modal === 'snapshot'}
        onClose={() => setModal(null)}
        title="Update wealth snapshot"
      >
        <Input
          label="Net worth"
          keyboardType="decimal-pad"
          value={snapshotForm.netWorth}
          onChangeText={(value) => setSnapshotForm({ ...snapshotForm, netWorth: value })}
          placeholder="1245000"
        />
        <Input
          label="Monthly income"
          keyboardType="decimal-pad"
          value={snapshotForm.monthlyIncome}
          onChangeText={(value) => setSnapshotForm({ ...snapshotForm, monthlyIncome: value })}
          placeholder="95000"
        />
        <Input
          label="Monthly expense"
          keyboardType="decimal-pad"
          value={snapshotForm.monthlyExpense}
          onChangeText={(value) => setSnapshotForm({ ...snapshotForm, monthlyExpense: value })}
          placeholder="52000"
        />
        <Input
          label="Savings"
          keyboardType="decimal-pad"
          value={snapshotForm.savings}
          onChangeText={(value) => setSnapshotForm({ ...snapshotForm, savings: value })}
          placeholder="430000"
        />
        <Button title="Save snapshot" onPress={saveSnapshot} />
      </AppModal>

      <AppModal
        visible={modal === 'transaction'}
        onClose={() => setModal(null)}
        title={transactionForm.type === 'income' ? 'Add income' : 'Add expense'}
      >
        <View style={styles.typePicker}>
          {['expense', 'income'].map((type) => (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: transactionForm.type === type }}
              key={type}
              onPress={() => setTransactionForm({ ...transactionForm, type })}
              style={[styles.typeOption, transactionForm.type === type && styles.typeOptionActive]}
            >
              <Text style={[styles.typeText, transactionForm.type === type && styles.typeTextActive]}>
                {type === 'expense' ? 'Expense' : 'Income'}
              </Text>
            </Pressable>
          ))}
        </View>
        <Input
          label="Amount"
          keyboardType="decimal-pad"
          value={transactionForm.amount}
          onChangeText={(value) => setTransactionForm({ ...transactionForm, amount: value })}
          placeholder="0"
        />
        <Input
          label="Category"
          value={transactionForm.category}
          onChangeText={(value) => setTransactionForm({ ...transactionForm, category: value })}
          placeholder={transactionForm.type === 'income' ? 'e.g. Salary' : 'e.g. Groceries'}
          autoCapitalize="sentences"
        />
        <Button
          title="Save transaction"
          onPress={saveTransaction}
          disabled={!transactionForm.amount || !transactionForm.category.trim()}
        />
      </AppModal>

      <AppModal visible={modal === 'plan'} onClose={() => setModal(null)} title="Budget & savings goal">
        <Input
          label="Monthly budget"
          keyboardType="decimal-pad"
          value={planForm.budget}
          onChangeText={(value) => setPlanForm({ ...planForm, budget: value })}
          placeholder="60000"
        />
        <Input
          label="Savings goal"
          keyboardType="decimal-pad"
          value={planForm.goal}
          onChangeText={(value) => setPlanForm({ ...planForm, goal: value })}
          placeholder="500000"
        />
        <Button title="Save plan" onPress={savePlan} />
      </AppModal>
    </>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { padding: spacing.xl, paddingTop: spacing['3xl'], paddingBottom: spacing['3xl'] },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: spacing.xl,
    },
    title: { fontSize: 28, fontWeight: '800', color: colors.textPrimary },
    subtitle: { fontSize: 14, color: colors.textSecondary, marginTop: spacing.xs },
    iconButton: {
      width: 42,
      height: 42,
      borderRadius: radius.full,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xs },
    tilePress: { width: '50%', padding: spacing.xs },
    tile: { minHeight: 120 },
    tileValue: { fontSize: 19, fontWeight: '800', color: colors.accentWealth, marginTop: spacing.sm },
    tileLabel: { fontSize: 12, color: colors.textMuted, marginTop: spacing.xs },
    actionRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
    actionButton: { flex: 1, paddingHorizontal: spacing.sm },
    planCard: { marginTop: spacing.xl },
    planHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    titleWithIcon: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    sectionIcon: {
      width: 26,
      height: 26,
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: `${colors.accentWealth}18`,
    },
    sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    planText: { fontSize: 13, color: colors.textSecondary, marginTop: 3 },
    goalPercent: { color: colors.success, fontWeight: '800', fontSize: 15 },
    progressTrack: {
      height: 7,
      borderRadius: radius.full,
      backgroundColor: colors.border,
      overflow: 'hidden',
      marginTop: spacing.md,
    },
    progressFill: { height: '100%', borderRadius: radius.full },
    progressCaption: { color: colors.textMuted, fontSize: 12, marginTop: spacing.sm },
    divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.lg },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: spacing.xl,
      marginBottom: spacing.sm,
    },
    sectionCaption: { color: colors.textMuted, fontSize: 12 },
    listCard: { overflow: 'hidden' },
    transactionRow: { padding: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
    transactionIcon: {
      width: 32,
      height: 32,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    transactionBody: { flex: 1 },
    rowTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: '600' },
    rowDetail: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
    transactionAmount: { fontWeight: '700', fontSize: 13 },
    emptyText: { padding: spacing.md, color: colors.textMuted, fontSize: 13, lineHeight: 19 },
    typePicker: {
      flexDirection: 'row',
      backgroundColor: colors.background,
      padding: 3,
      borderRadius: radius.md,
      marginBottom: spacing.lg,
    },
    typeOption: { flex: 1, paddingVertical: spacing.sm, alignItems: 'center', borderRadius: radius.sm },
    typeOptionActive: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    typeText: { color: colors.textMuted, fontWeight: '600', fontSize: 13 },
    typeTextActive: { color: colors.primary },
  });

export default WealthDashboardScreen;

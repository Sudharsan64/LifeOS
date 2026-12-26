import { validDate, dayKey } from '../../services/calendar';
import CloudPhoto from '../../components/CloudPhoto';
import {uploadPhotos} from '../../services/firebase/photos';
import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from 'react-native-vector-icons/Feather';
import { launchImageLibrary } from 'react-native-image-picker';
import { useTheme } from '../../theme/ThemeProvider';
import { AppModal, Button, Card, Input } from '../../components/common';
import { spacing, radius } from '../../theme/spacing';
import {
  addAppointment,
  addMedicine,
  addWater,
  removeAppointment,
  removeMedicine,
  setMedicineProof,
  toggleMedicineTaken,
  updateHealthMetrics,
} from '../../redux/slices/healthSlice';
import { readTodaySteps } from '../../services/health/stepCounterService';

const METRICS = [
  { key: 'bmi', label: 'BMI', icon: 'activity' },
  { key: 'weight', label: 'Weight (kg)', icon: 'user' },
  { key: 'waterIntakeMl', label: 'Water (ml)', icon: 'droplet' },
  { key: 'sleepHours', label: 'Sleep (hrs)', icon: 'moon' },
  { key: 'steps', label: 'Steps', icon: 'navigation' },
];

const numberFrom = (value) => {
  if (String(value).trim() === '') return undefined;
  const parsed = Number(String(value).replace(/,/g, ''));
  return Number.isFinite(parsed) ? parsed : undefined;
};

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

const HealthDashboardScreen = ({ navigation, route }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const dispatch = useDispatch();
  const { dashboard, medicines = [], appointments = [] } = useSelector((state) => state.health);
  const [modal, setModal] = useState(null);
  const history = useSelector((s) => s.health.history || null);
  const [metricsForm, setMetricsForm] = useState({});
  const [medicineForm, setMedicineForm] = useState({ name: '', times: '08:00' });
  const [appointmentForm, setAppointmentForm] = useState({ title: '', date: '' });
  const [syncingSteps, setSyncingSteps] = useState(false);

  const waterProgress = useMemo(
    () => Math.min(100, Math.round(((Number(dashboard.waterIntakeMl) || 0) / 2200) * 100)),
    [dashboard.waterIntakeMl],
  );

  const openMetrics = React.useCallback(() => {
    setMetricsForm({
      weight: dashboard.weight == null ? '' : String(dashboard.weight),
      height: dashboard.height == null ? '' : String(dashboard.height),
      waterIntakeMl: dashboard.waterIntakeMl == null ? '' : String(dashboard.waterIntakeMl),
      sleepHours: dashboard.sleepHours == null ? '' : String(dashboard.sleepHours),
      steps: dashboard.steps == null ? '' : String(dashboard.steps),
    });
    setModal('metrics');
  }, [dashboard]);

  const saveMetrics = () => {
    for (const [key, value] of Object.entries(metricsForm)) {
      if (!value.trim()) continue;
      const n = numberFrom(value);
      if (
        !/^\d+(\.\d+)?$/.test(value.trim()) ||
        n == null ||
        n > 10000000 ||
        (['height', 'weight'].includes(key) && n <= 0) ||
        (key === 'sleepHours' && n > 24) ||
        (['steps', 'waterIntakeMl'].includes(key) && !Number.isInteger(n))
      ) {
        return Alert.alert(
          'Check health values',
          'Use positive height and weight, 0–24 hours of sleep and whole numbers for steps and water.',
        );
      }
    }
    const payload = Object.entries(metricsForm).reduce((acc, [key, value]) => {
      const number = numberFrom(value);
      if (number !== undefined) acc[key] = number;
      return acc;
    }, {});
    const weight = payload.weight ?? dashboard.weight;
    const height = payload.height ?? dashboard.height;
    if (weight && height) payload.bmi = Number((weight / (height / 100) ** 2).toFixed(1));
    if (payload.steps !== undefined && payload.steps !== dashboard.steps) {
      payload.stepSource = 'Manual entry';
      payload.stepsSyncedAt = null;
    }
    dispatch(updateHealthMetrics(payload));
    setModal(null);
  };

  const saveMedicine = () => {
    if (!medicineForm.name.trim()) return;
    const sessions = medicineForm.times
      .split(',')
      .map((time) => time.trim())
      .filter(Boolean);
    if (
      !sessions.length ||
      new Set(sessions).size !== sessions.length ||
      sessions.some((time) => !TIME_PATTERN.test(time))
    ) {
      Alert.alert(
        'Check the dose times',
        'Enter distinct times in 24-hour format, such as 08:00 or 20:30.',
      );
      return;
    }
    dispatch(
      addMedicine({ name: medicineForm.name.trim(), sessions: sessions.map((time) => ({ time })) }),
    );
    setMedicineForm({ name: '', times: '08:00' });
    setModal(null);
  };

  const syncSteps = async () => {
    setSyncingSteps(true);
    try {
      const steps = await readTodaySteps();
      dispatch(
        updateHealthMetrics({
          steps,
          stepSource: 'Health Connect',
          stepsSyncedAt: new Date().toISOString(),
        }),
      );
    } catch (error) {
      Alert.alert(
        'Could not sync steps',
        error?.message || 'Check Health Connect permissions and try again.',
      );
    } finally {
      setSyncingSteps(false);
    }
  };

  const addDoseProof = async (medicineId, sessionId) => {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
        quality: 0.85,
        includeExtra: false,
      });
      if (result.didCancel) return;
      if (result.errorCode) throw new Error(result.errorMessage || 'Unable to select a photo.');
      const asset = result.assets?.find((item) => item.uri);
      if (asset?.uri) {
        const [photo]=await uploadPhotos([asset]);
        dispatch(
          setMedicineProof({
            medicineId,
            sessionId,
            proof: {
              ...photo,
              fileName: asset.fileName || 'Medicine dose photo',
              addedAt: new Date().toISOString(),
            },
          }),
        );
      }
    } catch (error) {
      Alert.alert('Could not add dose photo', error?.message || 'Please try choosing the photo again.');
    }
  };

  const saveAppointment = () => {
    if (!appointmentForm.title.trim() || !appointmentForm.date.trim()) return;
    if (!validDate(appointmentForm.date.trim()) || appointmentForm.date.trim() < dayKey())
      return Alert.alert('Enter today or a future date', 'Use YYYY-MM-DD.');
    dispatch(addAppointment({ title: appointmentForm.title.trim(), date: appointmentForm.date.trim() }));
    setAppointmentForm({ title: '', date: '' });
    setModal(null);
  };

  React.useEffect(() => {
    if (route.params?.quick) {
      navigation.setParams({ quick: false });
      openMetrics();
    }
  }, [route.params?.quick, navigation, openMetrics]);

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
            <Text style={styles.title}>Health</Text>
            <Text style={styles.subtitle}>Small actions, healthier days.</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            style={styles.iconButton}
            onPress={openMetrics}
            accessibilityLabel="Update health data"
          >
            <Icon name="edit-3" size={19} color={colors.primary} />
          </Pressable>
        </View>

        <Card style={styles.scoreCard}>
          <View style={styles.scoreHeading}>
            <View>
              <Text style={styles.eyebrow}>TODAY'S HEALTH SCORE</Text>
              <Text style={styles.score}>
                {dashboard.healthScore ?? 0}
                <Text style={styles.scoreSuffix}>/100</Text>
              </Text>
            </View>
            <View style={styles.scoreIcon}>
              <Icon name="heart" size={22} color={colors.accentHealth} />
            </View>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${dashboard.healthScore ?? 0}%` }]} />
          </View>
          <Text style={styles.scoreHint}>Based on your water, steps, sleep, and BMI entries.</Text>
        </Card>

        {history?.length > 0 && (
          <Button title="View daily history" variant="ghost" onPress={() => setModal('history')} />
        )}
        <View style={styles.grid}>
          {METRICS.map((metric) => (
            <Pressable
              accessibilityRole="button"
              key={metric.key}
              style={styles.tilePress}
              onPress={openMetrics}
            >
              <Card style={styles.tile} padded>
                <Icon name={metric.icon} size={16} color={colors.accentHealth} />
                <Text style={styles.tileValue}>{dashboard[metric.key] ?? '—'}</Text>
                <Text style={styles.tileLabel}>{metric.label}</Text>
              </Card>
            </Pressable>
          ))}
        </View>

        <Card style={styles.stepsCard}>
          <View style={styles.stepsHeader}>
            <View style={styles.stepsInfo}>
              <View style={styles.titleWithIcon}>
                <View style={styles.sectionIcon}>
                  <Icon name="activity" size={15} color={colors.accentHealth} />
                </View>
                <Text style={styles.sectionTitle}>Daily steps</Text>
              </View>
              <Text style={styles.stepsValue}>
                {Number(dashboard.steps) || 0} <Text style={styles.stepsGoal}>/ 8,000</Text>
              </Text>
              <Text style={styles.stepsSource}>
                {dashboard.stepSource === 'Health Connect' && dashboard.stepsSyncedAt
                  ? `Synced ${new Date(dashboard.stepsSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                  : 'Synced from your phone or entered manually'}
              </Text>
            </View>
            <Button
              title={
                syncingSteps
                  ? 'Syncing…'
                  : dashboard.stepSource === 'Health Connect'
                    ? 'Sync steps'
                    : 'Connect'
              }
              size="sm"
              onPress={syncSteps}
              disabled={syncingSteps}
            />
          </View>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(100, Math.round(((Number(dashboard.steps) || 0) / 8000) * 100))}%`,
                },
              ]}
            />
          </View>
          <Text style={styles.stepsHint}>
            Step progress also updates your health score. Connect Health Connect to read today’s phone
            steps.
          </Text>
        </Card>

        <Card style={styles.waterCard}>
          <View style={styles.waterTop}>
            <View>
              <View style={styles.titleWithIcon}>
                <View style={[styles.sectionIcon, styles.waterSectionIcon]}>
                  <Icon name="droplet" size={15} color={colors.info} />
                </View>
                <Text style={styles.sectionTitle}>Water goal</Text>
              </View>
              <Text style={styles.waterText}>{dashboard.waterIntakeMl || 0} / 2,200 ml</Text>
            </View>
            <Button title="+ 250 ml" size="sm" onPress={() => dispatch(addWater(250))} />
          </View>
          <View style={styles.waterTrack}>
            <View style={[styles.waterFill, { width: `${waterProgress}%` }]} />
          </View>
        </Card>

        <View style={styles.sectionHeader}>
          <View style={styles.titleWithIcon}>
            <View style={styles.sectionIcon}>
              <Icon name="plus-square" size={15} color={colors.accentHealth} />
            </View>
            <Text style={styles.sectionTitle}>Medicine reminders</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            accessibilityLabel="Add medicine"
            onPress={() => setModal('medicine')}
          >
            <Text style={styles.addLabel}>+ Add</Text>
          </Pressable>
        </View>
        <Card padded={false} style={styles.listCard}>
          {medicines.length ? (
            medicines.map((medicine, index) => {
              const sessions = medicine.sessions?.length
                ? medicine.sessions
                : [{ id: medicine.id, time: medicine.time, takenAt: medicine.takenAt }];
              return (
                <View
                  key={medicine.id}
                  style={[styles.medicineBlock, index < medicines.length - 1 && styles.rowBorder]}
                >
                  <View style={styles.medicineHeading}>
                    <View style={styles.medicineTitleBlock}>
                      <Text style={styles.rowTitle}>{medicine.name}</Text>
                      <Text style={styles.rowDetail}>
                        {sessions.length} dose session{sessions.length === 1 ? '' : 's'} each day
                      </Text>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Remove medicine"
                      onPress={() => confirmRemoval(removeMedicine(medicine.id))}
                      hitSlop={14}
                    >
                      <Icon name="trash-2" size={17} color={colors.textMuted} />
                    </Pressable>
                  </View>
                  {sessions.map((session) => {
                    const takenToday =
                      session.takenOn === dayKey() ||
                      (!session.takenOn && session.takenAt?.slice(0, 10) === dayKey()) ||
                      (!medicine.sessions?.length && medicine.taken);
                    return (
                      <View key={session.id} style={styles.sessionRow}>
                        <View style={styles.sessionTime}>
                          <Icon name="clock" size={14} color={colors.accentHealth} />
                          <Text style={styles.sessionTimeText}>{session.time}</Text>
                        </View>
                        {session.proof?.id ? (
                          <CloudPhoto id={session.proof.id}
                            style={styles.proofThumbnail}
                            accessibilityLabel="Medicine dose proof photo"
                          />
                        ) : null}
                        <Pressable
                          accessibilityRole="button"
                          style={styles.proofButton}
                          onPress={() => addDoseProof(medicine.id, session.id)}
                        >
                          <Icon name="camera" size={14} color={colors.primary} />
                          <Text style={styles.proofButtonText}>
                            {session.proof ? 'Photo added' : 'Add photo'}
                          </Text>
                        </Pressable>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={
                            medicine.name +
                            ' at ' +
                            session.time +
                            (takenToday ? ', undo taken' : ', mark taken')
                          }
                          style={[styles.takeButton, takenToday && styles.takeButtonDone]}
                          onPress={() =>
                            dispatch(
                              toggleMedicineTaken({ medicineId: medicine.id, sessionId: session.id }),
                            )
                          }
                        >
                          <Icon
                            name={takenToday ? 'check' : 'check-circle'}
                            size={14}
                            color={takenToday ? '#FFF' : colors.accentHealth}
                          />
                          <Text style={[styles.takeButtonText, takenToday && styles.takeButtonTextDone]}>
                            {takenToday ? 'Taken' : 'Mark taken'}
                          </Text>
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              );
            })
          ) : (
            <Text style={styles.emptyText}>Add a dose schedule. Enable reminders in Profile.</Text>
          )}
        </Card>

        <View style={styles.sectionHeader}>
          <View style={styles.titleWithIcon}>
            <View style={styles.sectionIcon}>
              <Icon name="calendar" size={15} color={colors.accentHealth} />
            </View>
            <Text style={styles.sectionTitle}>Appointments</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            accessibilityLabel="Add appointment"
            onPress={() => setModal('appointment')}
          >
            <Text style={styles.addLabel}>+ Add</Text>
          </Pressable>
        </View>
        <Card padded={false} style={styles.listCard}>
          {appointments.length ? (
            appointments.map((appointment, index) => (
              <View
                key={appointment.id}
                style={[styles.listRow, index < appointments.length - 1 && styles.rowBorder]}
              >
                <View style={styles.listMain}>
                  <View style={styles.calendarIcon}>
                    <Icon name="calendar" size={15} color={colors.primary} />
                  </View>
                  <View>
                    <Text style={styles.rowTitle}>{appointment.title}</Text>
                    <Text style={styles.rowDetail}>{appointment.date}</Text>
                  </View>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Remove appointment"
                  onPress={() => confirmRemoval(removeAppointment(appointment.id))}
                  hitSlop={14}
                >
                  <Icon name="x" size={19} color={colors.textMuted} />
                </Pressable>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>Keep your next doctor visit here.</Text>
          )}
        </Card>
      </ScrollView>

      <AppModal visible={modal === 'history'} title="Daily history" onClose={() => setModal(null)}>
        {history?.map((log) => (
          <View key={log.date} style={{ paddingVertical: 12 }}>
            <Text style={styles.rowTitle}>{log.date}</Text>
            <Text style={styles.rowDetail}>
              {log.steps} steps · {log.waterIntakeMl} ml · {log.sleepHours ?? '—'} hours of sleep
            </Text>
          </View>
        ))}
      </AppModal>
      <AppModal
        visible={modal === 'metrics'}
        onClose={() => setModal(null)}
        title="Update today's health"
      >
        <Input
          label="Weight (kg)"
          keyboardType="decimal-pad"
          value={metricsForm.weight}
          onChangeText={(value) => setMetricsForm({ ...metricsForm, weight: value })}
          placeholder="68"
        />
        <Input
          label="Height (cm)"
          keyboardType="decimal-pad"
          value={metricsForm.height}
          onChangeText={(value) => setMetricsForm({ ...metricsForm, height: value })}
          placeholder="172"
        />
        <Input
          label="Water (ml)"
          keyboardType="number-pad"
          value={metricsForm.waterIntakeMl}
          onChangeText={(value) => setMetricsForm({ ...metricsForm, waterIntakeMl: value })}
          placeholder="2200"
        />
        <Input
          label="Sleep (hours)"
          keyboardType="decimal-pad"
          value={metricsForm.sleepHours}
          onChangeText={(value) => setMetricsForm({ ...metricsForm, sleepHours: value })}
          placeholder="7.5"
        />
        <Input
          label="Steps"
          keyboardType="number-pad"
          value={metricsForm.steps}
          onChangeText={(value) => setMetricsForm({ ...metricsForm, steps: value })}
          placeholder="8000"
        />
        <Button title="Save health log" onPress={saveMetrics} />
      </AppModal>

      <AppModal
        visible={modal === 'medicine'}
        onClose={() => setModal(null)}
        title="Add medicine reminder"
      >
        <Input
          label="Medicine name"
          value={medicineForm.name}
          onChangeText={(value) => setMedicineForm({ ...medicineForm, name: value })}
          placeholder="e.g. Vitamin D"
          autoCapitalize="sentences"
        />
        <Input
          label="Dose times"
          value={medicineForm.times}
          onChangeText={(value) => setMedicineForm({ ...medicineForm, times: value })}
          placeholder="08:00, 20:00"
        />
        <Text style={styles.formHint}>
          Separate daily sessions with commas. Use 24-hour times, for example 08:00, 20:30.
        </Text>
        <Text style={styles.formHint}>
          You can attach a dose photo as proof. Photos stay on this device.
        </Text>
        <Button title="Add reminder" onPress={saveMedicine} disabled={!medicineForm.name.trim()} />
      </AppModal>

      <AppModal visible={modal === 'appointment'} onClose={() => setModal(null)} title="Add appointment">
        <Input
          label="Doctor or appointment"
          value={appointmentForm.title}
          onChangeText={(value) => setAppointmentForm({ ...appointmentForm, title: value })}
          placeholder="e.g. Dental check-up"
          autoCapitalize="sentences"
        />
        <Input
          label="Date"
          value={appointmentForm.date}
          onChangeText={(value) => setAppointmentForm({ ...appointmentForm, date: value })}
          placeholder="YYYY-MM-DD"
        />
        <Button
          title="Save appointment"
          onPress={saveAppointment}
          disabled={!appointmentForm.title.trim() || !appointmentForm.date.trim()}
        />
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
    scoreCard: { marginBottom: spacing.lg },
    scoreHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    eyebrow: { color: colors.accentHealth, fontSize: 12, fontWeight: '800', letterSpacing: 0.6 },
    score: { color: colors.textPrimary, fontSize: 34, fontWeight: '800', marginTop: spacing.xs },
    scoreSuffix: { fontSize: 16, color: colors.textMuted },
    scoreIcon: {
      width: 44,
      height: 44,
      borderRadius: radius.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: `${colors.accentHealth}18`,
    },
    progressTrack: {
      height: 8,
      backgroundColor: colors.border,
      borderRadius: radius.full,
      marginTop: spacing.md,
      overflow: 'hidden',
    },
    progressFill: { height: '100%', backgroundColor: colors.accentHealth, borderRadius: radius.full },
    scoreHint: { color: colors.textMuted, fontSize: 12, marginTop: spacing.sm },
    stepsCard: { marginTop: spacing.lg },
    stepsHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.md,
    },
    stepsInfo: { flex: 1 },
    stepsValue: { color: colors.accentHealth, fontSize: 24, fontWeight: '800', marginTop: spacing.xs },
    stepsGoal: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },
    stepsSource: { color: colors.textMuted, fontSize: 11, marginTop: 3 },
    stepsHint: { color: colors.textMuted, fontSize: 11, lineHeight: 16, marginTop: spacing.sm },
    grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xs },
    tilePress: { width: '50%', padding: spacing.xs },
    tile: { minHeight: 122 },
    tileValue: { fontSize: 22, fontWeight: '800', color: colors.accentHealth, marginTop: spacing.sm },
    tileLabel: { fontSize: 12, color: colors.textMuted, marginTop: spacing.xs },
    waterCard: { marginTop: spacing.lg },
    waterTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    titleWithIcon: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    sectionIcon: {
      width: 26,
      height: 26,
      borderRadius: 8,
      backgroundColor: `${colors.accentHealth}18`,
      alignItems: 'center',
      justifyContent: 'center',
    },
    waterSectionIcon: { backgroundColor: `${colors.info}18` },
    sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    waterText: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
    waterTrack: {
      height: 7,
      borderRadius: radius.full,
      backgroundColor: colors.border,
      overflow: 'hidden',
      marginTop: spacing.md,
    },
    waterFill: { height: '100%', backgroundColor: colors.info, borderRadius: radius.full },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: spacing.xl,
      marginBottom: spacing.sm,
    },
    addLabel: { color: colors.primary, fontSize: 13, fontWeight: '700' },
    listCard: { overflow: 'hidden' },
    listRow: {
      padding: spacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    medicineBlock: { padding: spacing.md },
    medicineHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    medicineTitleBlock: { flex: 1 },
    sessionRow: {
      flexWrap: 'wrap',
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      marginTop: spacing.md,
      paddingTop: spacing.sm,
      borderTopWidth: 1,
      borderTopColor: colors.divider,
    },
    sessionTime: { flexDirection: 'row', alignItems: 'center', gap: 4, minWidth: 58 },
    sessionTimeText: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
    proofThumbnail: { width: 28, height: 28, borderRadius: 6 },
    proofButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingVertical: 6,
      paddingHorizontal: 7,
      borderRadius: radius.sm,
      backgroundColor: `${colors.primary}10`,
    },
    proofButtonText: { color: colors.primary, fontSize: 10, fontWeight: '700' },
    takeButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingVertical: 6,
      paddingHorizontal: 7,
      borderRadius: radius.sm,
      backgroundColor: `${colors.accentHealth}12`,
    },
    takeButtonDone: { backgroundColor: colors.success },
    takeButtonText: { color: colors.accentHealth, fontSize: 10, fontWeight: '700' },
    takeButtonTextDone: { color: '#FFF' },
    rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
    listMain: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1 },
    check: {
      width: 22,
      height: 22,
      borderRadius: 7,
      borderWidth: 1.5,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkDone: { backgroundColor: colors.success, borderColor: colors.success },
    calendarIcon: {
      width: 28,
      height: 28,
      borderRadius: 8,
      backgroundColor: `${colors.primary}18`,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rowTitle: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
    rowDetail: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
    strike: { textDecorationLine: 'line-through', color: colors.textMuted },
    emptyText: { padding: spacing.md, color: colors.textMuted, fontSize: 13 },
    formHint: { color: colors.textMuted, fontSize: 12, lineHeight: 17, marginBottom: spacing.sm },
  });

export default HealthDashboardScreen;

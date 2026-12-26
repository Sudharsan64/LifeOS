import {useCloud} from '../../hooks/useCloud';
import Premium from '../../components/Premium';
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Switch, Alert } from 'react-native';
import { storage, BACKUP_KEY } from '../../services/vault';
import { verifyOwner } from '../../components/AccessGate';
import { persistor } from '../../redux/store';
import notifee from '@notifee/react-native';
import { syncReminderNotifications } from '../../services/notifications/reminderService';
import { shallowEqual } from 'react-redux';
import { dayKey } from '../../services/calendar';
import { startDay } from '../../redux/slices/healthSlice';
import { startMonth } from '../../redux/slices/wealthSlice';
import { useDispatch, useSelector } from 'react-redux';
import Icon from 'react-native-vector-icons/Feather';
import { useTheme } from '../../theme/ThemeProvider';
import { AppModal, Button, Card, Input } from '../../components/common';
import { spacing, radius } from '../../theme/spacing';
import {identity,emulator} from '../../services/firebase/client';
import {accountKey} from '../../services/firebase/sync';
import { updatePreferences, updateUser } from '../../redux/slices/authSlice';
import { signOutUser,changeName } from '../../services/firebase/authService';

const DEFAULT_PREFERENCES = {
  notifications: false,
  biometricLock: false,
  privateMode: false,
  lastBackup: null,
};

const ProfileHomeScreen = () => {
  const cloud=useCloud();
  const { colors, mode, toggleTheme } = useTheme();
  const styles = getStyles(colors);
  const dispatch = useDispatch();
  const { user, preferences: storedPreferences } = useSelector((state) => state.auth);
  const backupKey=BACKUP_KEY+':'+accountKey(user?.uid);
  const preferences = { ...DEFAULT_PREFERENCES, ...(storedPreferences || {}) };
  const dataSnapshot = useSelector(
    (state) => ({ health: state.health, wealth: state.wealth, relationship: state.relationship }),
    shallowEqual,
  );
  const [modal, setModal] = useState(null);
  const [profileForm, setProfileForm] = useState({ name: '', email: '' });
  const [backingUp, setBackingUp] = useState(false);

  const openEditProfile = () => {
    setProfileForm({ name: user?.displayName || '', email: user?.email || '' });
    setModal('edit');
  };

  const saveProfile=async()=>{
    if(!profileForm.name.trim())return;
    const email=profileForm.email.trim();
    if(!/^\S+@\S+\.\S+$/.test(email))return Alert.alert('Enter a valid email');
    try{
      if(email!==user.email){
        await identity.currentUser.verifyBeforeUpdateEmail(email);
        Alert.alert('Verify your new email',emulator?'The link is in the Auth emulator output.':'Follow the verification link sent to your new address, then sign in again.');
      }
      dispatch(updateUser(await changeName(profileForm.name.trim())));
      setModal(null);
    }catch{Alert.alert('Profile update failed','Check your connection and try again.')}
  };
  const updatePreference = (key, value) => dispatch(updatePreferences({ [key]: value }));

  const toggleLock = async () => {
    if (!(await verifyOwner('Change LifeOS app lock'))) return;
    updatePreference('biometricLock', !preferences.biometricLock);
    await persistor.flush();
  };
  const toggleNotifications = async (value) => {
    try {
      if (value && (await notifee.requestPermission()).authorizationStatus < 1) {
        updatePreference('notifications', false);
        return Alert.alert('Notifications blocked', 'Allow notifications in Android settings.', [
          { text: 'Cancel' },
          { text: 'Settings', onPress: () => notifee.openNotificationSettings() },
        ]);
      }
      updatePreference('notifications', value);
    } catch {
      Alert.alert('Could not change notification settings');
    }
  };
  const restore = async () => {
    try {
      const backup = JSON.parse(await storage.getItem(backupKey));
      const { health, wealth, relationship } = backup.data;
      if (
        backup.version !== 1 ||
        !health?.dashboard ||
        !wealth?.dashboard ||
        ![health.medicines, health.appointments, wealth.transactions, relationship.upcomingEvents].every(
          Array.isArray,
        )
      )
        throw new Error();
      Alert.alert(
        'Restore local backup?',
        'Replace synced records across your devices with the copy from ' +
          new Date(backup.createdAt).toLocaleString() +
          '? This cannot be undone.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Restore',
            style: 'destructive',
            onPress: async () => {
              if(identity.currentUser?.uid!==user.uid)return;
              dispatch({ type: 'workspace/restore', payload: backup.data });
              dispatch(startDay(dayKey()));
              dispatch(startMonth(dayKey().slice(0, 7)));
              await persistor.flush();
            },
          },
        ],
      );
    } catch {
      Alert.alert('No usable backup', 'Save a local backup before restoring.');
    }
  };
  const handleBackup = async () => {
    setBackingUp(true);
    try {
      const createdAt = new Date().toISOString();
      await storage.setItem(backupKey, JSON.stringify({ version: 1, createdAt, data: dataSnapshot }));
      dispatch(updatePreferences({ lastBackup: createdAt }));
      setModal('backup');
    } catch (error) {
      Alert.alert('Backup unavailable', 'LifeOS could not save a local backup right now.');
    } finally {
      setBackingUp(false);
    }
  };

  const handleLogout = async () => {
    try {
      await syncReminderNotifications({ enabled: false }).catch(()=>{});
      await signOutUser();
    } catch (error) {
      return Alert.alert('Sign out failed', 'Try again.');
    }

  };

  const formattedBackup = preferences.lastBackup
    ? new Date(preferences.lastBackup).toLocaleString()
    : 'No local backup yet';

  return (
    <>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(user?.displayName || 'G').slice(0, 1).toUpperCase()}</Text>
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.name}>{user?.displayName || 'LifeOS user'}</Text>
            <Text style={styles.email}>{user?.email || 'Firebase account'}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Edit profile"
            onPress={openEditProfile}
            hitSlop={10}
          >
            <Icon name="edit-3" size={18} color={colors.primary} />
          </Pressable>
        </View>

        <Pressable accessibilityRole="button" onPress={cloud.manage} style={styles.menuRow}>
         <View style={{flex:1}}><Text style={styles.menuLabel}>Cloud sync</Text><Text accessibilityLiveRegion="polite" style={styles.menuHint}>{cloud.status}</Text></View>
         <Icon name="refresh-cw" size={19} color={colors.primary}/>
        </Pressable>
        <Text style={styles.groupTitle}>Appearance</Text>
        <Card padded={false} style={styles.card}>
          <View style={[styles.menuRow, styles.rowBorder]}>
            <Text style={styles.menuLabel}>Reduce motion</Text>
            <Switch
              accessibilityLabel="Reduce motion"
              value={!!preferences.reduceMotion}
              onValueChange={(value) => updatePreference('reduceMotion', value)}
            />
          </View>
          <View style={styles.menuRow}>
            <View style={styles.menuLeft}>
              <Icon name={mode === 'dark' ? 'moon' : 'sun'} size={18} color={colors.primary} />
              <Text style={styles.menuLabel}>Dark mode</Text>
            </View>
            <Switch accessibilityLabel="Dark mode" value={mode === 'dark'} onValueChange={toggleTheme} />
          </View>
        </Card>

        <Text style={styles.groupTitle}>Account</Text>
        <Card padded={false} style={styles.card}>
          <Pressable
            accessibilityRole="button"
            style={[styles.menuRow, styles.rowBorder]}
            onPress={openEditProfile}
          >
            <View style={styles.menuLeft}>
              <Icon name="user" size={18} color={colors.primary} />
              <Text style={styles.menuLabel}>Edit profile</Text>
            </View>
            <Icon name="chevron-right" size={18} color={colors.textMuted} />
          </Pressable>
          <View style={[styles.menuRow, styles.rowBorder]}>
            <View style={styles.menuLeft}>
              <Icon name="bell" size={18} color={colors.primary} />
              <View>
                <Text style={styles.menuLabel}>Daily notifications</Text>
                <Text style={styles.menuHint}>Schedule discreet reminders on this phone</Text>
              </View>
            </View>
            <Switch
              accessibilityLabel="Daily notifications"
              value={preferences.notifications}
              onValueChange={toggleNotifications}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            style={styles.menuRow}
            onPress={() => setModal('subscription')}
          >
            <View style={styles.menuLeft}>
              <Icon name="star" size={18} color={colors.primary} />
              <View>
                <Text style={styles.menuLabel}>Subscription</Text>
                <Text style={styles.menuHint}>
                  {cloud.premium ? 'LifeOS Premium' : 'LifeOS Free'}
                </Text>
              </View>
            </View>
            <Icon name="chevron-right" size={18} color={colors.textMuted} />
          </Pressable>
        </Card>

        <Text style={styles.groupTitle}>Privacy & data</Text>
        <Card padded={false} style={styles.card}>
          <View style={[styles.menuRow, styles.rowBorder]}>
            <View style={styles.menuLeft}>
              <Icon name="eye-off" size={18} color={colors.primary} />
              <View>
                <Text style={styles.menuLabel}>Private mode</Text>
                <Text style={styles.menuHint}>Mask money and block screen captures</Text>
              </View>
            </View>
            <Switch
              accessibilityLabel="Private mode"
              value={preferences.privateMode}
              onValueChange={(value) => updatePreference('privateMode', value)}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            style={[styles.menuRow, styles.rowBorder]}
            onPress={() => setModal('security')}
          >
            <View style={styles.menuLeft}>
              <Icon name="shield" size={18} color={colors.primary} />
              <View>
                <Text style={styles.menuLabel}>Security</Text>
                <Text style={styles.menuHint}>
                  {preferences.biometricLock ? 'App lock enabled' : 'App lock off'}
                </Text>
              </View>
            </View>
            <Icon name="chevron-right" size={18} color={colors.textMuted} />
          </Pressable>
          {preferences.lastBackup && (
            <Pressable
              accessibilityRole="button"
              style={[styles.menuRow, styles.rowBorder]}
              onPress={restore}
            >
              <Text style={styles.menuLabel}>Restore backup</Text>
              <Icon name="rotate-ccw" size={18} color={colors.primary} />
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            style={styles.menuRow}
            onPress={handleBackup}
            disabled={backingUp}
          >
            <View style={styles.menuLeft}>
              <Icon name="save" size={18} color={colors.primary} />
              <View>
                <Text style={styles.menuLabel}>
                  {backingUp ? 'Saving local backup…' : 'Local backup'}
                </Text>
                <Text style={styles.menuHint}>{formattedBackup}</Text>
              </View>
            </View>
            <Icon name="chevron-right" size={18} color={colors.textMuted} />
          </Pressable>
        </Card>

        <Pressable accessibilityRole="button" style={styles.logoutBtn} onPress={handleLogout}>
          <Icon name="log-out" size={17} color={colors.danger} />
          <Text style={styles.logoutText}>Sign out</Text>
        </Pressable>
      </ScrollView>

      <AppModal visible={modal === 'edit'} onClose={() => setModal(null)} title="Edit profile">
        <Input
          label="Name"
          value={profileForm.name}
          onChangeText={(value) => setProfileForm({ ...profileForm, name: value })}
          placeholder="Your name"
          autoCapitalize="words"
        />
        <Input label="Sign-in email" value={profileForm.email} onChangeText={email=>setProfileForm({...profileForm,email})} keyboardType="email-address"/>
        <Text style={styles.modalCopy}>Changing your email requires verification and may require a recent sign-in.</Text>
        <Button title="Save profile" onPress={saveProfile} disabled={!profileForm.name.trim()} />
      </AppModal>

      <AppModal visible={modal === 'subscription'} onClose={() => setModal(null)} title="Your plan">
        <View style={styles.modalIcon}>
          <Icon name="heart" size={22} color={colors.primary} />
        </View>
        <Premium {...cloud}/>
      </AppModal>

      <AppModal visible={modal === 'security'} onClose={() => setModal(null)} title="Security">
        <View style={styles.modalIcon}>
          <Icon name="lock" size={22} color={colors.primary} />
        </View>
        <Text style={styles.modalTitle}>
          {preferences.biometricLock ? 'App lock is on' : 'Protect your workspace'}
        </Text>
        <Text style={styles.modalCopy}>
          Require device authentication at launch and after leaving LifeOS. Your open forms stay hidden
          until you unlock. Keep your device credentials available.
        </Text>
        <Button
          title={preferences.biometricLock ? 'Disable app lock' : 'Enable app lock'}
          onPress={toggleLock}
        />
      </AppModal>

      <AppModal visible={modal === 'backup'} onClose={() => setModal(null)} title="Local backup saved">
        <View style={styles.modalIcon}>
          <Icon name="check" size={22} color={colors.success} />
        </View>
        <Text style={styles.modalTitle}>Your records are backed up</Text>
        <Text style={styles.modalCopy}>
          Your encrypted snapshot includes records and photo references. Keep original photos separately.
          Restoring replaces current records.
        </Text>
        <Button title="Done" onPress={() => setModal(null)} />
      </AppModal>
    </>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { padding: spacing.xl, paddingTop: spacing['3xl'], paddingBottom: spacing['3xl'] },
    header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xl },
    avatar: {
      width: 58,
      height: 58,
      borderRadius: radius.full,
      backgroundColor: `${colors.primary}18`,
      borderWidth: 1,
      borderColor: `${colors.primary}40`,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: { color: colors.primary, fontSize: 22, fontWeight: '800' },
    headerInfo: { flex: 1 },
    name: { fontSize: 19, fontWeight: '800', color: colors.textPrimary },
    email: { fontSize: 13, color: colors.textSecondary, marginTop: 3 },
    groupTitle: {
      fontSize: 12,
      color: colors.textMuted,
      fontWeight: '800',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      marginBottom: spacing.sm,
      marginTop: spacing.lg,
    },
    card: { overflow: 'hidden' },
    menuRow: {
      minHeight: 60,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.md,
    },
    rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
    menuLeft: { paddingRight: 38, flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1 },
    menuLabel: { color: colors.textPrimary, fontSize: 14, fontWeight: '600' },
    menuHint: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
    logoutBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      marginTop: spacing.xl,
      padding: spacing.md,
    },
    logoutText: { color: colors.danger, fontSize: 15, fontWeight: '700' },
    modalIcon: {
      width: 46,
      height: 46,
      borderRadius: radius.full,
      backgroundColor: `${colors.primary}18`,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: spacing.md,
    },
    modalTitle: { fontSize: 18, fontWeight: '800', color: colors.textPrimary, marginBottom: spacing.sm },
    modalCopy: { color: colors.textSecondary, fontSize: 14, lineHeight: 21, marginBottom: spacing.xl },
  });

export default ProfileHomeScreen;

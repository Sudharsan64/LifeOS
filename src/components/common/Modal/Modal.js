// src/components/common/Modal/Modal.js
import { useSelector } from 'react-redux';
import { ProtectedSheet } from '../../ProtectedSheet';
import LockContext from '../../LockContext';
import useMotion from '../../../hooks/useMotion';
import React from 'react';
import { Modal as RNModal, ScrollView, View, Pressable, StyleSheet, Text } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { useTheme } from '../../../theme/ThemeProvider';
import { radius, spacing } from '../../../theme/spacing';

/**
 * Bottom-sheet style modal used for filters, quick actions, confirmations.
 * Usage:
 *   <AppModal visible={open} onClose={() => setOpen(false)} title="Filters">
 *     ...content
 *   </AppModal>
 */
const AppModal = ({ visible, onClose, title, children }) => {
  const { colors } = useTheme();
  const locked = React.useContext(LockContext);
  const motion = useMotion();
  const styles = getStyles(colors);
  const protectedMode = useSelector(
    (s) => !!(s.auth.preferences?.biometricLock || s.auth.preferences?.privateMode),
  );
  if (!visible || locked) return null;
  const Container = protectedMode ? ProtectedSheet : RNModal;

  return (
    <Container
      {...(protectedMode ? { onClose } : {})}
      visible={visible && !locked}
      transparent
      animationType={motion ? 'slide' : 'none'}
      onRequestClose={onClose}
    >
      <Pressable accessible={false} style={styles.overlay} onPress={onClose} />
      <View accessibilityViewIsModal style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.header}>
          {title ? <Text style={styles.title}>{title}</Text> : <View />}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={onClose}
            hitSlop={10}
          >
            <Icon name="x" size={20} color={colors.textMuted} />
          </Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
          {children}
        </ScrollView>
      </View>
    </Container>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    overlay: { flex: 1, backgroundColor: colors.overlay },
    sheet: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: colors.surface,
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      paddingHorizontal: spacing.lg,
      paddingBottom: spacing['2xl'],
      maxHeight: '85%',
    },
    handle: {
      alignSelf: 'center',
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.border,
      marginTop: spacing.sm,
      marginBottom: spacing.md,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: spacing.md,
    },
    title: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    content: {},
  });

export default AppModal;

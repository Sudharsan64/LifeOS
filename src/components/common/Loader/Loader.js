// src/components/common/Loader/Loader.js
import useMotion from '../../../hooks/useMotion';
import React, { useEffect, useRef } from 'react';
import { View, ActivityIndicator, StyleSheet, Animated } from 'react-native';
import { useTheme } from '../../../theme/ThemeProvider';
import { radius } from '../../../theme/spacing';

/** Simple full-area spinner for screen-level loading states. */
export const Loader = ({ size = 'large' }) => {
  const { colors } = useTheme();
  return (
    <View style={styles.center}>
      <ActivityIndicator accessibilityLabel="Loading" size={size} color={colors.primary} />
    </View>
  );
};

/**
 * Shimmering skeleton block for card/list placeholders while data loads.
 * Usage: <SkeletonBlock width={120} height={16} />
 */
export const SkeletonBlock = ({ width = '100%', height = 16, style }) => {
  const { colors } = useTheme();
  const motion = useMotion();
  const opacity = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    if (!motion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.35, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity, motion]);

  return (
    <Animated.View
      style={[
        { width, height, borderRadius: radius.sm, backgroundColor: colors.border, opacity },
        style,
      ]}
    />
  );
};

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});

export default Loader;

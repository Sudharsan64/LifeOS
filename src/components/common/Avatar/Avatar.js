// src/components/common/Avatar/Avatar.js
import React from 'react';
import { View, Image, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../../theme/ThemeProvider';

const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('') || '?';

/**
 * Circular avatar: shows the photo if `uri` is provided, otherwise
 * falls back to initials generated from `name`.
 */
const Avatar = ({ uri, name, size = 48 }) => {
  const { colors } = useTheme();
  const dimension = { width: size, height: size, borderRadius: size / 2 };

  if (uri) {
    return (
      <Image accessibilityLabel={name || 'Avatar'} source={{ uri }} style={[dimension, styles.image]} />
    );
  }

  return (
    <View
      accessible
      accessibilityLabel={name || 'Avatar'}
      style={[
        dimension,
        styles.fallback,
        { backgroundColor: colors.background, borderColor: colors.border },
      ]}
    >
      <Text style={[styles.initials, { color: colors.primary, fontSize: size * 0.38 }]}>
        {getInitials(name)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  image: { backgroundColor: '#E5E7EB' },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  initials: { fontWeight: '700' },
});

export default Avatar;

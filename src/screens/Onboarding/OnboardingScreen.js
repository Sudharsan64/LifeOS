// src/screens/Onboarding/OnboardingScreen.js
import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, useWindowDimensions } from 'react-native';
import { useDispatch } from 'react-redux';
import { useTheme } from '../../theme/ThemeProvider';
import { Button } from '../../components/common';
import { spacing } from '../../theme/spacing';
import { setOnboarded } from '../../redux/slices/authSlice';

const SLIDES = [
  {
    key: 'health',
    title: 'Master Your Health',
    body: 'Log steps, sleep and water. Keep medicine and appointment reminders together.',
  },
  {
    key: 'wealth',
    title: 'Grow Your Wealth',
    body: 'Record income and expenses, set a monthly budget and follow your savings goal.',
  },
  {
    key: 'relationship',
    title: 'Nurture Your Relationships',
    body: 'Plan important dates, save photos and keep a list of gift ideas.',
  },
];

/**
 * Full onboarding carousel. Full slide graphics/Lottie land in a later
 * pass — this is a working, swipeable, functional version.
 */
const OnboardingScreen = () => {
  const { colors } = useTheme();
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const listRef = useRef(null);
  const styles = getStyles(colors, width);

  const isLast = index === SLIDES.length - 1;

  const handleNext = () => {
    if (isLast) {
      dispatch(setOnboarded(true));
      return;
    }
    listRef.current?.scrollToIndex({ index: index + 1 });
  };

  return (
    <View style={styles.container}>
      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => {
          const newIndex = Math.round(e.nativeEvent.contentOffset.x / width);
          setIndex(newIndex);
        }}
        renderItem={({ item }) => (
          <View style={styles.slide}>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>
          </View>
        )}
      />

      <View style={styles.dots}>
        {SLIDES.map((s, i) => (
          <View
            key={s.key}
            style={[styles.dot, { backgroundColor: i === index ? colors.primary : colors.border }]}
          />
        ))}
      </View>

      <View style={styles.footer}>
        <Button
          title={isLast ? 'Get Started' : 'Next'}
          onPress={handleNext}
          size="lg"
          style={{ width: '100%' }}
        />
        {!isLast && (
          <Button
            title="Skip"
            variant="ghost"
            onPress={() => dispatch(setOnboarded(true))}
            style={{ marginTop: spacing.sm }}
          />
        )}
      </View>
    </View>
  );
};

const getStyles = (colors, width) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    slide: {
      width,
      paddingHorizontal: spacing['2xl'],
      paddingTop: spacing['3xl'] * 2,
    },
    title: { fontSize: 28, fontWeight: '800', color: colors.textPrimary, marginBottom: spacing.md },
    body: { fontSize: 16, color: colors.textSecondary, lineHeight: 24 },
    dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: spacing.lg },
    dot: { width: 8, height: 8, borderRadius: 4 },
    footer: { paddingHorizontal: spacing['2xl'], paddingBottom: spacing['2xl'], marginTop: 'auto' },
  });

export default OnboardingScreen;

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { colors, fonts, spacing } from '../theme';
import Icon from './Icon';

type Props = {
  title: string;
  subtitle?: string;
  /** 1-based step for the 3-segment progress bar; omit to hide it. */
  step?: number;
  totalSteps?: number;
};

export default function OnboardingHeader({
  title,
  subtitle,
  step,
  totalSteps = 3,
}: Props) {
  const navigation = useNavigation();

  return (
    <View style={styles.wrap}>
      <View style={styles.topRow}>
        <Pressable
          onPress={() => navigation.canGoBack() && navigation.goBack()}
          hitSlop={12}
        >
          <Icon name="arrowLeft" size={26} strokeWidth={2.2} color={colors.text} />
        </Pressable>
        {step != null && (
          <View style={styles.progress}>
            {Array.from({ length: totalSteps }).map((_, i) => (
              <View
                key={i}
                style={[
                  styles.segment,
                  { backgroundColor: i < step ? colors.primary : colors.track },
                ]}
              />
            ))}
          </View>
        )}
      </View>
      <Text style={styles.title}>{title}</Text>
      {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: spacing.screen,
    paddingTop: 12,
    paddingBottom: 20,
  },
  topRow: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  progress: { flexDirection: 'row', gap: 5 },
  segment: { width: 54, height: 6, borderRadius: 3 },
  title: {
    fontFamily: fonts.heading,
    fontSize: 26,
    lineHeight: 33,
    color: colors.primary,
    letterSpacing: -0.3,
  },
  subtitle: {
    marginTop: 4,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.textBody,
  },
});

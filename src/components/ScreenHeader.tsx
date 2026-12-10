import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
import Icon from './Icon';

type Props = {
  title: string;
  onBack?: () => void;
  right?: React.ReactNode;
};

/** "← Title" header used by All Dietitians, Favorites and My Bookings. */
export default function ScreenHeader({ title, onBack, right }: Props) {
  return (
    <View style={styles.row}>
      {onBack && (
        <Pressable
          onPress={onBack}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={styles.back}
        >
          <Icon name="arrowLeft" size={24} strokeWidth={2.3} color={colors.primary} />
        </Pressable>
      )}
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 17,
  },
  back: { marginRight: 12 },
  title: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 23,
    color: colors.primary,
    letterSpacing: -0.2,
  },
});

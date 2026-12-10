import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { colors, fonts, radius } from '../theme';
import Icon from './Icon';

type Props = {
  title: string;
  onPress: () => void;
  variant?: 'dark' | 'lime';
  withArrow?: boolean;
  disabled?: boolean;
  loading?: boolean;
  /** 50pt tall, smaller label — used in sheets */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
};

export default function PrimaryButton({
  title,
  onPress,
  variant = 'dark',
  withArrow = false,
  disabled = false,
  loading = false,
  compact = false,
  style,
}: Props) {
  const lime = variant === 'lime';
  const fg = lime ? colors.primary : colors.white;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        compact && styles.compact,
        { backgroundColor: lime ? colors.lime : colors.primary },
        (disabled || loading) && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <Text
          style={[styles.title, compact && styles.titleCompact, { color: fg }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
        >
          {title}
        </Text>
      )}
      {withArrow && (
        <View
          style={[
            styles.arrow,
            { backgroundColor: lime ? colors.primary : colors.white },
          ]}
        >
          <Icon
            name="arrowRight"
            size={20}
            strokeWidth={2.4}
            color={lime ? colors.lime : colors.primary}
          />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 56,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  compact: { height: 50 },
  title: {
    fontFamily: fonts.bold,
    fontSize: 17,
  },
  titleCompact: { fontSize: 15 },
  arrow: {
    position: 'absolute',
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
});

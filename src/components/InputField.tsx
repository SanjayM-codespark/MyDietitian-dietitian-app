import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { colors, fonts, radius } from '../theme';
import Icon, { IconName } from './Icon';

type Props = TextInputProps & {
  icon: IconName;
  /** Static unit shown on the right, e.g. "kg". */
  suffix?: string;
  /** Makes the field a tappable selector (e.g. opens a date picker) instead of a text input. */
  onPress?: () => void;
  /** Unit shown on the right (e.g. "Cm"); tapping it calls onUnitPress. */
  unit?: string;
  onUnitPress?: () => void;
};

export default function InputField({
  icon,
  unit,
  onUnitPress,
  onPress,
  suffix,
  style,
  onFocus,
  onBlur,
  ...rest
}: Props) {
  const [focused, setFocused] = useState(false);
  const filled = !!rest.value;

  const Container = onPress ? Pressable : View;

  return (
    <Container
      onPress={onPress}
      style={[
        styles.box,
        (focused || filled) && styles.boxActive,
        focused && styles.boxFocused,
      ]}
    >
      <Icon
        name={icon}
        size={22}
        color={filled || focused ? colors.textBody : colors.placeholder}
      />
      <TextInput
        placeholderTextColor={colors.placeholder}
        style={[styles.input, style]}
        editable={!onPress && rest.editable !== false}
        pointerEvents={onPress ? 'none' : 'auto'}
        onFocus={e => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={e => {
          setFocused(false);
          onBlur?.(e);
        }}
        {...rest}
      />
      {!!suffix && <Text style={styles.unitText}>{suffix}</Text>}
      {!!unit && (
        <Pressable onPress={onUnitPress} hitSlop={10} style={styles.unit}>
          <Text style={styles.unitText}>{unit}</Text>
          <Icon name="chevronDown" size={16} strokeWidth={2.2} color={colors.text} />
        </Pressable>
      )}
    </Container>
  );
}

const styles = StyleSheet.create({
  box: {
    height: 54,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  boxActive: { borderColor: colors.borderStrong },
  boxFocused: { borderColor: colors.primary },
  input: {
    flex: 1,
    height: '100%',
    fontFamily: fonts.medium,
    fontSize: 15,
    color: colors.text,
    paddingVertical: 0,
  },
  unit: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  unitText: { fontFamily: fonts.medium, fontSize: 13, color: colors.textSoft },
});

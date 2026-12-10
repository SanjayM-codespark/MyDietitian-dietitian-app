import React from 'react';
import { Keyboard, LayoutAnimation, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius } from '../theme';
import Icon from './Icon';

type Props = {
  options: string[];
  /** selected option(s) */
  value: string[];
  onChange: (value: string[]) => void;
  /** pick several (checkboxes) instead of one */
  multiple?: boolean;
  open: boolean;
  onToggle: () => void;
  placeholder?: string;
  accessibilityLabel: string;
};

/** Inline drop-down from the Figma: the box expands to list the options under the placeholder. */
export default function SelectField({
  options,
  value,
  onChange,
  multiple = false,
  open,
  onToggle,
  placeholder = 'Select from below',
  accessibilityLabel,
}: Props) {
  const toggle = () => {
    Keyboard.dismiss();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    onToggle();
  };

  const pick = (opt: string) => {
    if (multiple) {
      onChange(value.includes(opt) ? value.filter(v => v !== opt) : [...value, opt]);
    } else {
      onChange([opt]);
      toggle(); // a single choice closes the list
    }
  };

  const summary = value.join(', ');

  return (
    <View style={[styles.box, (open || value.length > 0) && styles.boxActive, open && styles.boxOpen]}>
      <Pressable
        onPress={toggle}
        style={styles.head}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${accessibilityLabel}${summary ? `, ${summary}` : ''}`}
      >
        <Text style={[styles.headText, !summary && styles.placeholder]} numberOfLines={1}>
          {summary || placeholder}
        </Text>
        <Icon name={open ? 'chevronUp' : 'chevronDown'} size={20} strokeWidth={2.2} color={colors.text} />
      </Pressable>

      {open &&
        options.map(opt => {
          const on = value.includes(opt);
          return (
            <Pressable
              key={opt}
              onPress={() => pick(opt)}
              style={({ pressed }) => [styles.option, pressed && styles.pressed]}
              accessibilityRole={multiple ? 'checkbox' : 'radio'}
              accessibilityState={{ checked: on }}
            >
              <Text style={[styles.optionText, on && styles.optionOn]}>{opt}</Text>
              {on && (
                <View style={styles.tick}>
                  <Icon name="check" size={11} strokeWidth={3} color={colors.white} />
                </View>
              )}
            </Pressable>
          );
        })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 15,
  },
  boxActive: { borderColor: colors.borderStrong },
  boxOpen: { paddingBottom: 6 },
  head: { height: 54, flexDirection: 'row', alignItems: 'center', gap: 10 },
  headText: { flex: 1, fontFamily: fonts.medium, fontSize: 15, color: colors.text },
  placeholder: { color: colors.placeholder },
  option: { height: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pressed: { opacity: 0.6 },
  optionText: { fontFamily: fonts.medium, fontSize: 15, color: colors.textBody },
  optionOn: { fontFamily: fonts.bold, color: colors.primary },
  tick: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

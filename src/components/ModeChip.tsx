import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Mode, MODE_CHIP } from '../data/practice';
import { colors, fonts } from '../theme';
import Icon from './Icon';

export default function ModeChip({ mode }: { mode: Mode }) {
  return (
    <View style={styles.chip}>
      <Icon
        name={mode === 'video' ? 'video' : 'location'}
        size={13}
        strokeWidth={2.2}
        color={colors.primary}
      />
      <Text style={styles.text}>{MODE_CHIP[mode]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.limeTint,
  },
  text: { fontFamily: fonts.bold, fontSize: 10.5, color: colors.primary },
});

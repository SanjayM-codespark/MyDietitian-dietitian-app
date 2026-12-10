import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../theme';
import WheelColumn, { ITEM_HEIGHT } from '../WheelColumn';

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const MINUTES = ['00', '15', '30', '45'];
const PERIODS = ['AM', 'PM'];

type Props = {
  /** minutes since midnight (snapped to 15 min) */
  value: number;
  onChange: (mins: number) => void;
};

/** hh : mm : AM/PM wheels, in 15-minute steps. */
export default function TimeWheel({ value, onChange }: Props) {
  const h24 = Math.floor(value / 60);
  const hourIdx = (h24 % 12 || 12) - 1;
  const minIdx = Math.min(3, Math.round((value % 60) / 15));
  const pm = h24 >= 12 ? 1 : 0;

  const set = (hi: number, mi: number, p: number) => {
    const h12 = hi + 1; // 1..12
    const h = (h12 % 12) + (p ? 12 : 0);
    onChange(h * 60 + mi * 15);
  };

  return (
    <View style={styles.row}>
      <View style={styles.band} pointerEvents="none" />
      <WheelColumn data={HOURS} index={hourIdx} onChange={i => set(i, minIdx, pm)} />
      <WheelColumn data={MINUTES} index={minIdx} onChange={i => set(hourIdx, i, pm)} />
      <WheelColumn data={PERIODS} index={pm} onChange={i => set(hourIdx, minIdx, i)} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', marginVertical: 8 },
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: ITEM_HEIGHT * 2,
    height: ITEM_HEIGHT,
    borderRadius: 10,
    backgroundColor: colors.limeTint,
  },
});

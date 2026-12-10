import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../theme';
import Icon from '../Icon';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const sameDay = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime();

type Props = {
  selected: Date;
  minDate: Date;
  maxDate: Date;
  onSelect: (date: Date) => void;
};

/** Month grid for picking a day (shown inside a sheet). */
export default function CalendarGrid({ selected, minDate, maxDate, onSelect }: Props) {
  const [month, setMonth] = useState(new Date(selected.getFullYear(), selected.getMonth(), 1));

  const min = startOfDay(minDate);
  const max = startOfDay(maxDate);
  const canPrev = new Date(month.getFullYear(), month.getMonth(), 0) >= min; // last day of prev month
  const canNext = new Date(month.getFullYear(), month.getMonth() + 1, 1) <= max;

  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const leading = month.getDay();
  const cells: (Date | null)[] = [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ];
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  const shift = (delta: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1));

  return (
    <View>
      <View style={styles.monthRow}>
        <Pressable
          onPress={() => canPrev && shift(-1)}
          disabled={!canPrev}
          hitSlop={10}
          style={[styles.nav, !canPrev && styles.navOff]}
          accessibilityLabel="Previous month"
        >
          <Icon name="arrowLeft" size={18} strokeWidth={2.2} color={colors.primary} />
        </Pressable>
        <Text style={styles.monthLabel}>
          {MONTHS[month.getMonth()]}, {month.getFullYear()}
        </Text>
        <Pressable
          onPress={() => canNext && shift(1)}
          disabled={!canNext}
          hitSlop={10}
          style={[styles.nav, !canNext && styles.navOff]}
          accessibilityLabel="Next month"
        >
          <Icon name="arrowRight" size={18} strokeWidth={2.2} color={colors.primary} />
        </Pressable>
      </View>

      <View style={styles.week}>
        {WEEKDAYS.map(w => (
          <Text key={w} style={styles.weekday}>
            {w}
          </Text>
        ))}
      </View>

      <View style={styles.grid}>
        {cells.map((d, i) => {
          if (!d) {
            return <View key={`e${i}`} style={styles.cell} />;
          }
          const disabled = d < min || d > max;
          const isSelected = sameDay(d, selected);
          const isToday = sameDay(d, new Date());
          return (
            <View key={d.toISOString()} style={styles.cell}>
              <Pressable
                disabled={disabled}
                onPress={() => onSelect(d)}
                style={[styles.day, isSelected && styles.dayOn]}
                accessibilityRole="button"
                accessibilityState={{ disabled, selected: isSelected }}
                accessibilityLabel={`${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`}
              >
                <Text
                  style={[
                    styles.dayText,
                    isToday && styles.dayToday,
                    disabled && styles.dayOff,
                    isSelected && styles.dayTextOn,
                  ]}
                >
                  {d.getDate()}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  nav: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.limeTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navOff: { opacity: 0.35 },
  monthLabel: { fontFamily: fonts.bold, fontSize: 15.5, color: colors.primary },
  week: { flexDirection: 'row', marginBottom: 4 },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.semiBold,
    fontSize: 11.5,
    color: colors.textMuted,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  day: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  dayOn: { backgroundColor: colors.primary },
  dayText: { fontFamily: fonts.semiBold, fontSize: 13.5, color: colors.text },
  dayToday: { color: colors.primary, fontFamily: fonts.bold, textDecorationLine: 'underline' },
  dayOff: { color: '#C3C9C5' },
  dayTextOn: { color: colors.white, textDecorationLine: 'none' },
});

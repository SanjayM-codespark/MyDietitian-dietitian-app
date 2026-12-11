import React, { useState } from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Card from '../components/Card';
import Icon from '../components/Icon';
import PrimaryButton from '../components/PrimaryButton';
import ScreenHeader from '../components/ScreenHeader';
import TimeSheet from '../components/TimeSheet';
import { errorMessage } from '../api/client';
import { usePractice } from '../context/PracticeContext';
import { DAYS, formatMinutes, Range } from '../data/practice';
import { ScreenProps } from '../navigation/types';
import { colors, fonts, radius } from '../theme';
import { appAlert } from '../components/AppAlert';

type Picker = 'start' | 'end' | 'breakStart' | 'breakEnd';
const PICKER_TITLE: Record<Picker, string> = {
  start: 'Start Time',
  end: 'End Time',
  breakStart: 'Break Start',
  breakEnd: 'Break End',
};

function TimeBox({ label, value, onPress }: { label: string; value: number; onPress: () => void }) {
  return (
    <View style={styles.timeCol}>
      <Text style={styles.timeLabel}>{label}</Text>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.timeBox, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${formatMinutes(value)}`}
      >
        <Icon name="clock" size={16} strokeWidth={1.9} color={colors.text} />
        <Text style={styles.timeText}>{formatMinutes(value)}</Text>
        <Icon name="chevronDown" size={18} strokeWidth={2.2} color={colors.text} />
      </Pressable>
    </View>
  );
}

const overlaps = (a: Range, b: Range) => a.start < b.end && b.start < a.end;

export default function DayAvailabilityScreen({ navigation, route }: ScreenProps<'DayAvailability'>) {
  const insets = useSafeAreaInsets();
  const { availability, setDay } = usePractice();
  const [saving, setSaving] = useState(false);
  const label = DAYS.find(d => d.key === route.params.day)!.label;
  const saved = availability[route.params.day];

  const [enabled, setEnabled] = useState(saved.enabled);
  const [hours, setHours] = useState<Range>(saved.hours);
  const [breaks, setBreaks] = useState<Range[]>(saved.breaks);
  const [draftBreak, setDraftBreak] = useState<Range>({ start: 15 * 60 + 30, end: 16 * 60 });
  const [picker, setPicker] = useState<Picker | null>(null);

  const pickerValue =
    picker === 'start'
      ? hours.start
      : picker === 'end'
      ? hours.end
      : picker === 'breakStart'
      ? draftBreak.start
      : draftBreak.end;

  const onPicked = (mins: number) => {
    if (picker === 'start') {
      setHours(h => ({ ...h, start: mins }));
    } else if (picker === 'end') {
      setHours(h => ({ ...h, end: mins }));
    } else if (picker === 'breakStart') {
      setDraftBreak(b => ({ ...b, start: mins }));
    } else if (picker === 'breakEnd') {
      setDraftBreak(b => ({ ...b, end: mins }));
    }
    setPicker(null);
  };

  const addBreak = () => {
    const b = draftBreak;
    if (b.end <= b.start) {
      appAlert('Check the break time', 'The break must end after it starts.', undefined, { tone: 'warning', icon: 'clock' });
    } else if (b.start < hours.start || b.end > hours.end) {
      appAlert('Check the break time', 'Breaks must fall within your consultation hours.', undefined, { tone: 'warning', icon: 'clock' });
    } else if (breaks.some(x => overlaps(x, b))) {
      appAlert('Check the break time', 'This break overlaps one you’ve already added.', undefined, { tone: 'warning', icon: 'clock' });
    } else {
      setBreaks(prev => [...prev, b].sort((x, y) => x.start - y.start));
    }
  };

  const save = async () => {
    if (enabled && hours.end <= hours.start) {
      appAlert('Check your hours', 'The end time must be after the start time.', undefined, { tone: 'warning', icon: 'clock' });
      return;
    }
    // drop any breaks that no longer fit the hours
    const fitting = breaks.filter(b => b.start >= hours.start && b.end <= hours.end);
    setSaving(true);
    try {
      await setDay(route.params.day, { enabled, hours, breaks: fitting });
      navigation.goBack();
    } catch (e) {
      appAlert('Could not save', errorMessage(e), undefined, { tone: 'warning' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title={`${label} – Availability`} onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card style={styles.dayCard}>
          <View style={styles.dayIcon}>
            <Icon name="calendarTab" size={20} strokeWidth={1.8} color={colors.text} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.dayTitle}>{label}</Text>
            <Text style={styles.dayText}>Set your consultation hours and breaks for this day.</Text>
          </View>
          <Switch
            value={enabled}
            onValueChange={setEnabled}
            trackColor={{ false: colors.track, true: colors.primary }}
            thumbColor={colors.white}
            accessibilityLabel={`Available on ${label}`}
          />
        </Card>

        <View style={!enabled && styles.dimmed} pointerEvents={enabled ? 'auto' : 'none'}>
          <Card style={styles.block}>
            <Text style={styles.blockTitle}>Consultation Hours</Text>
            <Text style={styles.blockText}>Set the time range when you're available for bookings.</Text>
            <View style={styles.timeRow}>
              <TimeBox label="Start Time" value={hours.start} onPress={() => setPicker('start')} />
              <TimeBox label="End Time" value={hours.end} onPress={() => setPicker('end')} />
            </View>
          </Card>

          <Card style={styles.block}>
            <Text style={styles.blockTitle}>
              Break Time Slots <Text style={styles.optional}>(Optional)</Text>
            </Text>
            <Text style={styles.blockText}>Add break times when you're not available for bookings.</Text>
            <View style={styles.timeRow}>
              <TimeBox label="Start Time" value={draftBreak.start} onPress={() => setPicker('breakStart')} />
              <TimeBox label="End Time" value={draftBreak.end} onPress={() => setPicker('breakEnd')} />
            </View>

            {breaks.length > 0 && <Text style={styles.added}>Added Breaks</Text>}
            {breaks.map(b => (
              <View key={`${b.start}-${b.end}`} style={styles.breakRow}>
                <Icon name="clock" size={16} strokeWidth={1.9} color={colors.text} />
                <Text style={styles.breakText}>
                  {formatMinutes(b.start)} - {formatMinutes(b.end)}
                </Text>
                <Pressable
                  onPress={() => setBreaks(prev => prev.filter(x => x !== b))}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove break ${formatMinutes(b.start)} to ${formatMinutes(b.end)}`}
                >
                  <Icon name="trash" size={19} strokeWidth={1.8} color={colors.danger} />
                </Pressable>
              </View>
            ))}

            <Pressable onPress={addBreak} style={({ pressed }) => [styles.addBreak, pressed && styles.pressed]}>
              <View style={styles.plus}>
                <Text style={styles.plusText}>+</Text>
              </View>
              <Text style={styles.addBreakText}>Add Break Time</Text>
            </Pressable>
          </Card>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <PrimaryButton title="Save Changes" withArrow onPress={save} loading={saving} />
      </View>

      <TimeSheet
        visible={!!picker}
        title={picker ? PICKER_TITLE[picker] : ''}
        value={pickerValue}
        onClose={() => setPicker(null)}
        onDone={onPicked}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  dimmed: { opacity: 0.45 },
  content: { paddingHorizontal: 17, paddingTop: 12, paddingBottom: 24, gap: 14 },
  dayCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dayIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EEF3EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayTitle: { fontFamily: fonts.bold, fontSize: 15.5, color: colors.text },
  dayText: { marginTop: 3, fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: colors.textBody },
  block: { marginTop: 14 },
  blockTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.primary },
  optional: { fontFamily: fonts.regular, fontSize: 13, color: colors.textBody },
  blockText: { marginTop: 3, fontFamily: fonts.regular, fontSize: 12, color: colors.textBody },
  timeRow: { flexDirection: 'row', gap: 14, marginTop: 14 },
  timeCol: { flex: 1 },
  timeLabel: { marginBottom: 8, fontFamily: fonts.semiBold, fontSize: 13, color: colors.text },
  timeBox: {
    height: 46,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  timeText: { flex: 1, fontFamily: fonts.bold, fontSize: 12.5, color: colors.text },
  added: { marginTop: 18, marginBottom: 10, fontFamily: fonts.bold, fontSize: 16, color: colors.primary },
  breakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 46,
    paddingHorizontal: 12,
    marginBottom: 10,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
  },
  breakText: { flex: 1, fontFamily: fonts.bold, fontSize: 12.5, color: colors.text },
  addBreak: {
    marginTop: 8,
    height: 48,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: '#BFE3A6',
    backgroundColor: '#F1FAE9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  plus: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusText: { marginTop: -2, fontFamily: fonts.bold, fontSize: 18, color: colors.white },
  addBreakText: { fontFamily: fonts.bold, fontSize: 14.5, color: colors.primary },
  footer: { paddingHorizontal: 17, paddingTop: 12 },
});

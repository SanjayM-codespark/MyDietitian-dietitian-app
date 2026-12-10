import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Appointment, formatDate, formatMinutes } from '../data/practice';
import { colors, fonts, radius } from '../theme';
import Icon, { IconName } from './Icon';
import PrimaryButton from './PrimaryButton';
import BottomSheet from './sheets/BottomSheet';
import CalendarGrid from './sheets/CalendarGrid';
import TimeWheel from './sheets/TimeWheel';

type Props = {
  appointment: Appointment | null;
  onClose: () => void;
  onConfirm: (start: Date) => void;
};

const MAX_DAYS_AHEAD = 60;

function Field({ label, value, icon, onPress }: { label: string; value: string; icon: IconName; onPress: () => void }) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.field, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${value}`}
      >
        <Text style={styles.fieldText}>{value}</Text>
        <Icon name={icon} size={20} strokeWidth={1.8} color={colors.text} />
      </Pressable>
    </>
  );
}

/**
 * "Reschedule Consultation" — pick a new date and start time.
 * The date and time pickers open inside the same sheet (no stacked modals).
 */
export default function RescheduleSheet({ appointment, onClose, onConfirm }: Props) {
  const [step, setStep] = useState<'form' | 'date' | 'time'>('form');
  const [day, setDay] = useState(new Date());
  const [mins, setMins] = useState(10 * 60);

  useEffect(() => {
    if (appointment) {
      const s = appointment.start;
      setDay(new Date(s.getFullYear(), s.getMonth(), s.getDate()));
      setMins(s.getHours() * 60 + s.getMinutes());
      setStep('form');
    }
  }, [appointment]);

  const today = new Date();
  const min = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const max = new Date(min.getTime() + MAX_DAYS_AHEAD * 86400000);
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(mins / 60), mins % 60);
  const inPast = start.getTime() <= Date.now();

  const title = step === 'date' ? 'Select Date' : step === 'time' ? 'Start Time' : 'Reschedule Consultation';

  return (
    <BottomSheet visible={!!appointment} title={title} onClose={step === 'form' ? onClose : () => setStep('form')}>
      {step === 'form' && (
        <View>
          <Text style={styles.sub}>Choose a new date and time for this consultation.</Text>
          <Field label="Select Date" value={formatDate(day)} icon="calendar" onPress={() => setStep('date')} />
          <Field label="Start Time" value={formatMinutes(mins)} icon="clock" onPress={() => setStep('time')} />
          {inPast && <Text style={styles.error}>Please choose a time later than now.</Text>}
          <PrimaryButton
            title="Confirm Reschedule"
            disabled={inPast}
            onPress={() => onConfirm(start)}
            style={styles.confirm}
          />
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </View>
      )}

      {step === 'date' && (
        <CalendarGrid
          selected={day}
          minDate={min}
          maxDate={max}
          onSelect={d => {
            setDay(d);
            setStep('form');
          }}
        />
      )}

      {step === 'time' && (
        <View>
          <TimeWheel value={mins} onChange={setMins} />
          <PrimaryButton title="Done" compact onPress={() => setStep('form')} />
        </View>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sub: { marginTop: -4, marginBottom: 6, fontFamily: fonts.regular, fontSize: 13, color: colors.textSoft },
  label: { marginTop: 14, marginBottom: 8, fontFamily: fonts.bold, fontSize: 14.5, color: colors.text },
  field: {
    height: 52,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldText: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
  pressed: { opacity: 0.7 },
  error: { marginTop: 10, fontFamily: fonts.medium, fontSize: 12.5, color: colors.danger },
  confirm: { marginTop: 24 },
  cancel: {
    marginTop: 12,
    height: 54,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: { fontFamily: fonts.bold, fontSize: 16, color: colors.primary },
});

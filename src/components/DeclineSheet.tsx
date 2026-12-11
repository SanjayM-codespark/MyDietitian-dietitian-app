import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Appointment } from '../data/practice';
import { useOptions } from '../hooks/useOptions';
import { colors, fonts } from '../theme';
import Icon from './Icon';
import PrimaryButton from './PrimaryButton';
import BottomSheet from './sheets/BottomSheet';

type Props = {
  appointment: Appointment | null;
  onClose: () => void;
  onConfirm: (reason: string) => void;
};

/** Decline a request / cancel a consultation with a reason (GET options → decline_reasons). */
export default function DeclineSheet({ appointment, onClose, onConfirm }: Props) {
  const { declineReasons } = useOptions();
  const [reason, setReason] = useState<string | null>(null);
  const [other, setOther] = useState('');

  useEffect(() => {
    if (appointment) {
      setReason(null);
      setOther('');
    }
  }, [appointment]);

  const pending = appointment?.status === 'pending';
  const isOther = reason === 'Other';
  const finalReason = isOther ? other.trim() || 'Other' : reason ?? '';

  return (
    <BottomSheet
      visible={!!appointment}
      title={pending ? 'Decline Request' : 'Cancel Consultation'}
      onClose={onClose}
    >
      <Text style={styles.sub}>
        {appointment?.patient.name} will be notified and refunded to their wallet. Let them know why:
      </Text>
      <View style={styles.list}>
        {declineReasons.map(r => {
          const on = r === reason;
          return (
            <Pressable
              key={r}
              onPress={() => setReason(r)}
              style={[styles.option, on && styles.optionOn]}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
            >
              <Text style={[styles.optionText, on && styles.optionTextOn]}>{r}</Text>
              <View style={[styles.radio, on && styles.radioOn]}>
                {on && <Icon name="check" size={11} strokeWidth={3} color={colors.white} />}
              </View>
            </Pressable>
          );
        })}
      </View>
      {isOther && (
        <TextInput
          value={other}
          onChangeText={t => setOther(t.slice(0, 255))}
          placeholder="Write a short reason"
          placeholderTextColor={colors.placeholder}
          style={styles.input}
          autoFocus
        />
      )}
      <PrimaryButton
        title={pending ? 'Decline Request' : 'Cancel Consultation'}
        disabled={!reason}
        onPress={() => onConfirm(finalReason)}
        style={styles.button}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sub: { fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 20, color: colors.textBody },
  list: { marginTop: 14, gap: 8 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  optionOn: { borderColor: colors.primary, backgroundColor: colors.limeTint },
  optionText: { flex: 1, fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  optionTextOn: { fontFamily: fonts.bold, color: colors.primary },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: colors.primary, backgroundColor: colors.primary },
  input: {
    marginTop: 10,
    height: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text,
  },
  button: { marginTop: 18 },
});

import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Appointment, formatWhen, getPatient } from '../data/practice';
import { colors, fonts } from '../theme';
import Card from './Card';
import Icon from './Icon';
import ModeChip from './ModeChip';

type Props = {
  appointment: Appointment;
  onPress: () => void;
  onAccept: () => void;
  onJoin: () => void;
  onReschedule: () => void;
  onCancel: () => void;
};

/** One appointment on the Appointments screen (all three tabs). */
export default function AppointmentCard({ appointment: a, onPress, onAccept, onJoin, onReschedule, onCancel }: Props) {
  const p = getPatient(a.patientId);
  const active = a.status === 'pending' || a.status === 'upcoming';

  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${p.name}, ${a.type}, ${formatWhen(a.start)}`}>
      <Card>
        <View style={styles.head}>
          <Image source={p.avatar} style={styles.avatar} />
          <View style={styles.flex}>
            <View style={styles.nameRow}>
              <Text style={styles.name} numberOfLines={1}>
                {p.name}
              </Text>
              {active && <ModeChip mode={a.mode} />}
              {a.status === 'declined' && (
                <View style={[styles.status, styles.statusCancelled]}>
                  <Text style={[styles.statusText, styles.statusTextCancelled]}>Cancelled</Text>
                </View>
              )}
            </View>
            <Text style={styles.type}>{a.type}</Text>
            <View style={styles.whenRow}>
              <View style={styles.whenLeft}>
                <Icon name="calendar" size={14} strokeWidth={1.8} color={colors.textSoft} />
                <Text style={styles.when}>{formatWhen(a.start)}</Text>
              </View>
              {a.status === 'completed' && (
                <View style={[styles.status, styles.statusDone]}>
                  <Text style={[styles.statusText, styles.statusTextDone]}>Completed</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {a.status === 'declined' && (
          <View style={styles.notice}>
            <Icon name="info" size={15} strokeWidth={1.8} color={colors.danger} />
            <Text style={styles.noticeText}>You have declined this appointment.</Text>
          </View>
        )}

        {active && (
          <View style={styles.actions}>
            {a.status === 'pending' ? (
              <Pressable onPress={onAccept} style={({ pressed }) => [styles.btn, styles.primary, pressed && styles.pressed]}>
                <Text style={styles.primaryText}>Accept</Text>
              </Pressable>
            ) : (
              <Pressable onPress={onJoin} style={({ pressed }) => [styles.btn, styles.primary, pressed && styles.pressed]}>
                <Text style={styles.primaryText}>{a.mode === 'video' ? 'Join' : 'Start'}</Text>
              </Pressable>
            )}
            <Pressable onPress={onReschedule} style={({ pressed }) => [styles.btn, styles.outline, pressed && styles.pressed]}>
              <Icon name="calendar" size={15} strokeWidth={1.9} color={colors.primary} />
              <Text style={styles.outlineText}>Reschedule</Text>
            </Pressable>
            <Pressable onPress={onCancel} style={({ pressed }) => [styles.btn, styles.danger, pressed && styles.pressed]}>
              <Text style={styles.dangerText}>{a.status === 'pending' ? 'Decline' : 'Cancel'}</Text>
            </Pressable>
          </View>
        )}
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 62, height: 62, borderRadius: 31, backgroundColor: '#E6E7E5' },
  nameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  name: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  type: { marginTop: 4, fontFamily: fonts.medium, fontSize: 13, color: colors.textSoft },
  whenRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 3 },
  whenLeft: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  when: { fontFamily: fonts.medium, fontSize: 13, color: colors.textSoft },
  status: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  statusDone: { backgroundColor: colors.primary },
  statusCancelled: { backgroundColor: colors.dangerTint },
  statusText: { fontFamily: fonts.bold, fontSize: 11 },
  statusTextDone: { color: colors.white },
  statusTextCancelled: { color: colors.danger },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    padding: 10,
    borderRadius: 8,
    backgroundColor: colors.dangerTint,
  },
  noticeText: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.danger },
  actions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  btn: { height: 40, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  pressed: { opacity: 0.75 },
  primary: { flex: 1, backgroundColor: colors.primary },
  primaryText: { fontFamily: fonts.bold, fontSize: 14, color: colors.white },
  outline: { flex: 1.15, borderWidth: 1.2, borderColor: colors.primary },
  outlineText: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.primary },
  danger: { flex: 0.85, backgroundColor: '#F1F3F2' },
  dangerText: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.danger },
});

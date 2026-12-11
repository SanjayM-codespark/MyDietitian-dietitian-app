import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { formatRM, formatShortDate, Payout } from '../data/practice';
import { colors, fonts } from '../theme';
import Icon from './Icon';

const STATUS: Record<Payout['status'], { label: string; bg: string; fg: string }> = {
  pending: { label: 'Pending', bg: '#FDF1D6', fg: '#C98A12' },
  requested: { label: 'Requested', bg: '#E4EEFF', fg: '#3B6FD8' },
  paid: { label: 'Paid', bg: colors.limeTint, fg: colors.primary },
};

export default function PayoutRow({ payout, last }: { payout: Payout; last?: boolean }) {
  const s = STATUS[payout.status];
  return (
    <View style={[styles.row, !last && styles.divider]}>
      <View style={styles.icon}>
        <Icon name="calendar" size={18} strokeWidth={1.8} color={colors.text} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.amount}>{formatRM(payout.amount)}</Text>
        <Text style={styles.date} numberOfLines={1}>
          {payout.patientName} · {formatShortDate(payout.consultationDate)}
        </Text>
      </View>
      <View style={[styles.badge, { backgroundColor: s.bg }]}>
        <Text style={[styles.badgeText, { color: s.fg }]}>{s.label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EEF3EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  amount: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  date: { marginTop: 3, fontFamily: fonts.semiBold, fontSize: 11.5, color: colors.textBody },
  badge: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
  badgeText: { fontFamily: fonts.semiBold, fontSize: 13 },
});

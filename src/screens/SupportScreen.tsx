import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Pressable,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorMessage } from '../api/client';
import { ApiTicket, listTickets } from '../api/dietitian';
import Icon from '../components/Icon';
import PrimaryButton from '../components/PrimaryButton';
import ScreenHeader from '../components/ScreenHeader';
import { formatShortDate } from '../data/practice';
import { ScreenProps } from '../navigation/types';
import { colors, fonts } from '../theme';

export const TICKET_CATEGORIES: { id: string; label: string }[] = [
  { id: 'booking', label: 'Booking' },
  { id: 'payment', label: 'Payment & Refund' },
  { id: 'account', label: 'Account' },
  { id: 'technical', label: 'App Issue' },
  { id: 'complaint', label: 'Complaint' },
  { id: 'other', label: 'Other' },
];

export const categoryLabel = (id: string) => TICKET_CATEGORIES.find(c => c.id === id)?.label ?? id;

/** Status chip colours — open / answered / closed. */
export function TicketStatus({ status }: { status: string }) {
  const closed = /closed|resolved/i.test(status);
  const waiting = /open|pending/i.test(status);
  const tone = closed
    ? { bg: colors.track, fg: colors.textSoft }
    : waiting
    ? { bg: colors.warningTint, fg: colors.warning }
    : { bg: colors.limeTint, fg: colors.primary };
  return (
    <View style={[styles.status, { backgroundColor: tone.bg }]}>
      <Text style={[styles.statusText, { color: tone.fg }]}>{status.charAt(0).toUpperCase() + status.slice(1)}</Text>
    </View>
  );
}

// Help & Support — the patient's tickets (GET /support/tickets) and the support email.
export default function SupportScreen({ navigation }: ScreenProps<'Support'>) {
  const insets = useSafeAreaInsets();
  const [tickets, setTickets] = useState<ApiTicket[] | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pulling, setPulling] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await listTickets();
      setTickets(res.data);
      setEmail(res.support_email);
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onPull = async () => {
    setPulling(true);
    await load();
    setPulling(false);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title="Help & Support" onBack={() => navigation.goBack()} />

      <FlatList
        data={tickets ?? []}
        keyExtractor={t => t.id}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 100 }]}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={onPull} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            <View style={styles.hero}>
              <View style={styles.heroIcon}>
                <Icon name="help" size={26} strokeWidth={1.8} color={colors.primary} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.heroTitle}>How can we help?</Text>
                <Text style={styles.heroSub}>
                  Raise a ticket about a payout, booking or the app — our team replies here.
                </Text>
              </View>
            </View>
            {!!email && (
              <Pressable
                style={({ pressed }) => [styles.email, pressed && styles.pressed]}
                onPress={() => Linking.openURL(`mailto:${email}`)}
                accessibilityRole="link"
                accessibilityLabel={`Email support at ${email}`}
              >
                <Icon name="mail" size={20} strokeWidth={1.8} color={colors.text} />
                <Text style={styles.emailText} numberOfLines={1}>
                  {email}
                </Text>
                <Icon name="chevronRight" size={18} strokeWidth={2.2} color={colors.text} />
              </Pressable>
            )}
            <Text style={styles.section}>My Tickets</Text>
          </>
        }
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.ticket, pressed && styles.pressed]}
            onPress={() => navigation.navigate('Ticket', { ticketId: item.id })}
            accessibilityRole="button"
            accessibilityLabel={`${item.subject}, ${item.status}`}
          >
            <View style={styles.ticketTop}>
              <Text style={styles.code}>{item.code}</Text>
              <TicketStatus status={item.status} />
            </View>
            <Text style={styles.subject} numberOfLines={2}>
              {item.subject}
            </Text>
            <Text style={styles.meta}>
              {categoryLabel(item.category)} · Updated {formatShortDate(new Date(item.updated_at))}
            </Text>
          </Pressable>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            {tickets == null && !error ? (
              <ActivityIndicator color={colors.primary} />
            ) : error ? (
              <>
                <Text style={styles.emptyTitle}>Could not load your tickets</Text>
                <Text style={styles.emptySub}>{error}</Text>
                <Pressable onPress={load} hitSlop={8}>
                  <Text style={styles.retry}>Try again</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Icon name="chat" size={40} strokeWidth={1.5} color={colors.textMuted} />
                <Text style={styles.emptyTitle}>No tickets yet</Text>
                <Text style={styles.emptySub}>Need help? Raise a ticket and we’ll get back to you.</Text>
              </>
            )}
          </View>
        }
      />

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <PrimaryButton title="Raise a Ticket" onPress={() => navigation.navigate('NewTicket')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  pressed: { opacity: 0.85 },
  list: { paddingHorizontal: 17, paddingTop: 8, gap: 12 },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.limeTint,
  },
  heroIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.primary },
  heroSub: { marginTop: 3, fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 18, color: colors.textSoft },
  email: {
    marginTop: 12,
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  emailText: { flex: 1, fontFamily: fonts.semiBold, fontSize: 14, color: colors.text },
  section: { marginTop: 22, marginBottom: 0, fontFamily: fonts.bold, fontSize: 15.5, color: colors.primary },
  ticket: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.surface,
    shadowColor: '#0B1F14',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  ticketTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  code: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textMuted },
  subject: { marginTop: 8, fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  meta: { marginTop: 6, fontFamily: fonts.medium, fontSize: 12, color: colors.textSoft },
  status: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  statusText: { fontFamily: fonts.bold, fontSize: 11.5 },
  empty: { alignItems: 'center', paddingTop: 50, paddingHorizontal: 30 },
  emptyTitle: { marginTop: 14, fontFamily: fonts.bold, fontSize: 15, color: colors.primary },
  emptySub: { marginTop: 4, fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, textAlign: 'center' },
  retry: { marginTop: 14, fontFamily: fonts.bold, fontSize: 13, color: colors.primary },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 17,
    paddingTop: 12,
    backgroundColor: colors.background,
  },
});

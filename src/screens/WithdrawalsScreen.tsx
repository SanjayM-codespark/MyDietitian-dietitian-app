import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorMessage } from '../api/client';
import { ApiWithdrawal, getWithdrawals } from '../api/dietitian';
import Card from '../components/Card';
import Icon from '../components/Icon';
import ScreenHeader from '../components/ScreenHeader';
import { formatRM, formatShortDate } from '../data/practice';
import { ScreenProps } from '../navigation/types';
import { colors, fonts } from '../theme';

const STATUS: Record<string, { label: string; bg: string; fg: string }> = {
  requested: { label: 'Requested', bg: '#E4EEFF', fg: '#3B6FD8' },
  released: { label: 'Paid', bg: colors.limeTint, fg: colors.primary },
};

// Withdrawal requests and whether the admin has released them (GET /earnings/withdrawals).
export default function WithdrawalsScreen({ navigation }: ScreenProps<'Withdrawals'>) {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<ApiWithdrawal[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pulling, setPulling] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems((await getWithdrawals()).data);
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

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title="Withdrawals" onBack={() => navigation.goBack()} />
      <FlatList
        data={items ?? []}
        keyExtractor={w => w.id}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
        refreshControl={
          <RefreshControl
            refreshing={pulling}
            onRefresh={async () => {
              setPulling(true);
              await load();
              setPulling(false);
            }}
            tintColor={colors.primary}
          />
        }
        renderItem={({ item }) => {
          const s = STATUS[item.status] ?? { label: item.status, bg: colors.track, fg: colors.textSoft };
          return (
            <Card style={styles.card}>
              <View style={styles.top}>
                <Text style={styles.amount}>{formatRM(item.amount)}</Text>
                <View style={[styles.badge, { backgroundColor: s.bg }]}>
                  <Text style={[styles.badgeText, { color: s.fg }]}>{s.label}</Text>
                </View>
              </View>
              <Text style={styles.meta}>
                {item.reference} · {item.consultations} consultation{item.consultations === 1 ? '' : 's'}
              </Text>
              <Text style={styles.meta}>
                {item.bank_name} ••••{item.account_last4}
              </Text>
              <Text style={styles.meta}>
                Requested {formatShortDate(new Date(item.requested_at))}
                {item.released_at ? ` · Paid ${formatShortDate(new Date(item.released_at))}` : ''}
              </Text>
              {!!item.note && <Text style={styles.note}>{item.note}</Text>}
            </Card>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            {items == null && !error ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <>
                <Icon name="wallet" size={40} strokeWidth={1.5} color={colors.textMuted} />
                <Text style={styles.emptyTitle}>{error ? 'Could not load withdrawals' : 'No withdrawals yet'}</Text>
                {!!error && <Text style={styles.emptySub}>{error}</Text>}
              </>
            )}
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  list: { paddingHorizontal: 17, paddingTop: 12, gap: 12 },
  card: { gap: 4 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  amount: { fontFamily: fonts.bold, fontSize: 18, color: colors.text },
  badge: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
  badgeText: { fontFamily: fonts.semiBold, fontSize: 13 },
  meta: { fontFamily: fonts.medium, fontSize: 12.5, color: colors.textSoft },
  note: { marginTop: 6, fontFamily: fonts.regular, fontSize: 12.5, color: colors.textBody },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyTitle: { marginTop: 14, fontFamily: fonts.bold, fontSize: 15, color: colors.primary },
  emptySub: { marginTop: 4, fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, textAlign: 'center' },
});

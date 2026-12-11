import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorMessage } from '../api/client';
import { getPayouts } from '../api/dietitian';
import { toPayout } from '../api/mappers';
import PayoutRow from '../components/PayoutRow';
import ScreenHeader from '../components/ScreenHeader';
import { Payout } from '../data/practice';
import { ScreenProps } from '../navigation/types';
import { colors, fonts } from '../theme';

// Every consultation's payout (GET /earnings/payouts), a page at a time.
export default function PayoutHistoryScreen({ navigation }: ScreenProps<'PayoutHistory'>) {
  const insets = useSafeAreaInsets();
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [page, setPage] = useState(0);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (next: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getPayouts(next);
      const list = res.data.map(toPayout);
      setPayouts(prev => (next === 1 ? list : [...prev, ...list.filter(p => !prev.some(x => x.id === p.id))]));
      setPage(res.meta?.current_page ?? next);
      setLastPage(res.meta?.last_page ?? next);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load(1);
    }, [load]),
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title="Payout History" onBack={() => navigation.goBack()} />
      <FlatList
        data={payouts}
        keyExtractor={p => p.id}
        style={styles.card}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        onEndReached={() => !loading && !error && page < lastPage && load(page + 1)}
        onEndReachedThreshold={0.4}
        renderItem={({ item, index }) => <PayoutRow payout={item} last={index === payouts.length - 1} />}
        ListFooterComponent={loading && payouts.length > 0 ? <ActivityIndicator style={styles.more} /> : null}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator style={styles.more} color={colors.primary} />
          ) : (
            <Text style={styles.empty}>{error ?? 'No payouts yet.'}</Text>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  card: { marginHorizontal: 17, marginTop: 12, marginBottom: 12, borderRadius: 16, backgroundColor: colors.surface },
  content: { paddingHorizontal: 14 },
  more: { marginVertical: 16 },
  empty: { paddingVertical: 12, fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
});

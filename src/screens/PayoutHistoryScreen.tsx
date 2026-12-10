import React from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Card from '../components/Card';
import PayoutRow from '../components/PayoutRow';
import ScreenHeader from '../components/ScreenHeader';
import { usePractice } from '../context/PracticeContext';
import { ScreenProps } from '../navigation/types';
import { colors, fonts } from '../theme';

export default function PayoutHistoryScreen({ navigation }: ScreenProps<'PayoutHistory'>) {
  const insets = useSafeAreaInsets();
  const { payouts } = usePractice();

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title="Payout History" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <Card style={styles.list}>
          {payouts.length === 0 ? (
            <Text style={styles.empty}>No payouts yet.</Text>
          ) : (
            payouts.map((p, i) => <PayoutRow key={p.id} payout={p} last={i === payouts.length - 1} />)
          )}
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 17, paddingTop: 12 },
  list: { paddingVertical: 2 },
  empty: { paddingVertical: 12, fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
});

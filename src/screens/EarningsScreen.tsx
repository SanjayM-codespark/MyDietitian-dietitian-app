import React from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import Card from '../components/Card';
import Icon from '../components/Icon';
import PayoutRow from '../components/PayoutRow';
import ScreenHeader from '../components/ScreenHeader';
import { TAB_BAR_SPACE } from '../components/TabBar';
import { usePractice } from '../context/PracticeContext';
import { formatRM } from '../data/practice';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { colors, fonts } from '../theme';
import { appAlert } from '../components/AppAlert';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Earnings'>,
  NativeStackScreenProps<RootStackParamList>
>;

const TOTAL_THIS_MONTH = 2840; // TODO: from the API
const PREVIEW = 3;

/** Gold "RM" coin for the earnings card. */
function Coin({ size }: { size: number }) {
  const r = size / 2;
  return (
    <Svg width={size} height={size}>
      <Defs>
        <LinearGradient id="coin" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFD86B" />
          <Stop offset="1" stopColor="#E59A12" />
        </LinearGradient>
      </Defs>
      <Circle cx={r} cy={r} r={r} fill="url(#coin)" />
      <Circle cx={r} cy={r} r={r * 0.78} fill="none" stroke="#FFE9A8" strokeWidth={3} />
      <SvgText
        x={r}
        y={r + size * 0.12}
        fontSize={size * 0.34}
        fontWeight="900"
        fontStyle="italic"
        fill="#FFFFFF"
        stroke="#D48806"
        strokeWidth={1}
        textAnchor="middle"
      >
        RM
      </SvgText>
    </Svg>
  );
}

export default function EarningsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { payouts, pendingAmount, requestWithdrawal } = usePractice();

  const withdraw = () =>
    appAlert('Request withdrawal?', `${formatRM(pendingAmount)} will be sent to your registered bank account.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Request',
        onPress: () => {
          // TODO: API
          requestWithdrawal();
          appAlert('Withdrawal requested', 'You’ll be notified once the payout is processed.', undefined, { tone: 'success' });
        },
      },
    ], { icon: 'wallet' });

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title="Earnings" onBack={() => navigation.navigate('Home')} />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + TAB_BAR_SPACE }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.total}>
          <View style={styles.totalTop}>
            <View style={styles.totalIcon}>
              <Icon name="coins" size={16} strokeWidth={1.8} color={colors.primary} />
            </View>
            <Text style={styles.totalLabel}>Total Earnings</Text>
          </View>
          <Text style={styles.totalValue}>{formatRM(TOTAL_THIS_MONTH)}</Text>
          <View style={styles.monthPill}>
            <Text style={styles.monthText}>This Month</Text>
          </View>
          <View style={styles.coin} pointerEvents="none">
            <Coin size={120} />
          </View>
        </View>

        <View style={styles.pending}>
          <View style={styles.pendingTop}>
            <Icon name="info" size={24} strokeWidth={1.7} color={colors.text} />
            <View style={styles.flex}>
              <Text style={styles.pendingTitle}>Pending Amount</Text>
              <Text style={styles.pendingText}>
                {pendingAmount > 0
                  ? 'You can request withdrawal for your pending earnings.'
                  : 'No pending earnings right now.'}
              </Text>
            </View>
          </View>
          <View style={styles.pendingBottom}>
            <Text style={styles.pendingAmount}>RM {pendingAmount}</Text>
            <Pressable
              onPress={withdraw}
              disabled={pendingAmount === 0}
              style={({ pressed }) => [styles.withdraw, pendingAmount === 0 && styles.disabled, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <Icon name="wallet" size={20} strokeWidth={1.8} color={colors.white} />
              <Text style={styles.withdrawText}>Request Withdrawal</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.section}>Payout History</Text>
          <Pressable onPress={() => navigation.navigate('PayoutHistory')} hitSlop={10}>
            <Text style={styles.viewAll}>View All</Text>
          </Pressable>
        </View>
        <Card style={styles.list}>
          {payouts.length === 0 ? (
            <Text style={styles.empty}>No payouts yet.</Text>
          ) : (
            payouts
              .slice(0, PREVIEW)
              .map((p, i, arr) => <PayoutRow key={p.id} payout={p} last={i === arr.length - 1} />)
          )}
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.45 },
  content: { paddingHorizontal: 17, paddingTop: 12 },
  total: { borderRadius: 18, padding: 18, backgroundColor: colors.primary, overflow: 'hidden' },
  totalTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  totalIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  totalLabel: { fontFamily: fonts.medium, fontSize: 14, color: colors.white },
  totalValue: { marginTop: 10, fontFamily: fonts.heading, fontSize: 28, color: colors.white },
  monthPill: {
    alignSelf: 'flex-start',
    marginTop: 12,
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: colors.white,
  },
  monthText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.primary },
  coin: { position: 'absolute', right: -18, bottom: -18, transform: [{ rotate: '-12deg' }] },
  pending: { marginTop: 16, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.surface },
  pendingTop: { flexDirection: 'row', gap: 12, padding: 16, backgroundColor: '#EEF6E4' },
  pendingTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.primary },
  pendingText: { marginTop: 3, fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 19, color: colors.textBody },
  pendingBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
  pendingAmount: { fontFamily: fonts.bold, fontSize: 22, color: colors.text },
  withdraw: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 48,
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  withdrawText: { fontFamily: fonts.bold, fontSize: 14, color: colors.white },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, marginBottom: 10 },
  section: { fontFamily: fonts.bold, fontSize: 16, color: colors.primary },
  viewAll: { fontFamily: fonts.bold, fontSize: 12, color: colors.primary },
  list: { paddingVertical: 2 },
  empty: { paddingVertical: 12, fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
});

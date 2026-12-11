import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps, useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import { errorMessage, isApiError } from '../api/client';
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
  const { earnings, payouts, pendingAmount, requestWithdrawal, refreshEarnings } = usePractice();
  const [withdrawing, setWithdrawing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshEarnings().catch(() => {});
    }, [refreshEarnings]),
  );

  const bank = earnings?.bank;
  const withdraw = () =>
    appAlert(
      'Request withdrawal?',
      bank
        ? `${formatRM(pendingAmount)} will be sent to ${bank.bank_name} ••••${bank.account_last4}.`
        : `${formatRM(pendingAmount)} will be sent to your registered bank account.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Request',
          onPress: async () => {
            setWithdrawing(true);
            try {
              const message = await requestWithdrawal();
              appAlert('Withdrawal requested', message, undefined, { tone: 'success' });
            } catch (e) {
              // e.g. "Add your bank account (Profile → Bank details) before withdrawing."
              const noBank = isApiError(e) && !!e.field('bank');
              appAlert(
                'Could not request withdrawal',
                errorMessage(e),
                noBank
                  ? [
                      { text: 'Later', style: 'cancel' },
                      { text: 'Add Bank Account', onPress: () => navigation.navigate('BankDetails') },
                    ]
                  : undefined,
                { tone: 'warning' },
              );
            } finally {
              setWithdrawing(false);
            }
          },
        },
      ],
      { icon: 'wallet' },
    );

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
          <Text style={styles.totalValue}>{earnings ? formatRM(earnings.this_month) : '–'}</Text>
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
            <Text style={styles.pendingAmount}>{formatRM(pendingAmount)}</Text>
            <Pressable
              onPress={withdraw}
              disabled={pendingAmount === 0 || withdrawing}
              style={({ pressed }) => [
                styles.withdraw,
                (pendingAmount === 0 || withdrawing) && styles.disabled,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
            >
              <Icon name="wallet" size={20} strokeWidth={1.8} color={colors.white} />
              <Text style={styles.withdrawText}>Request Withdrawal</Text>
            </Pressable>
          </View>
        </View>

        {/* the rest of GET /earnings: where money is in the payout pipeline, and the bank on file */}
        {earnings && (
          <View style={styles.summary}>
            {[
              { label: 'Total Earned', value: formatRM(earnings.total_earned) },
              { label: 'Requested', value: formatRM(earnings.requested_amount) },
              { label: 'Paid Out', value: formatRM(earnings.paid_amount) },
            ].map(x => (
              <View key={x.label} style={styles.summaryItem}>
                <Text style={styles.summaryValue} numberOfLines={1} adjustsFontSizeToFit>
                  {x.value}
                </Text>
                <Text style={styles.summaryLabel}>{x.label}</Text>
              </View>
            ))}
          </View>
        )}
        <Pressable
          onPress={() => navigation.navigate('BankDetails')}
          style={({ pressed }) => [styles.bank, pressed && styles.pressed]}
          accessibilityRole="button"
        >
          <Icon name="wallet" size={20} strokeWidth={1.8} color={colors.text} />
          <Text style={styles.bankText} numberOfLines={1}>
            {bank ? `${bank.bank_name} ••••${bank.account_last4}` : 'Add a bank account for withdrawals'}
          </Text>
          <Text style={styles.bankLink}>{bank ? 'Change' : 'Add'}</Text>
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate('Withdrawals')}
          style={({ pressed }) => [styles.bank, pressed && styles.pressed]}
          accessibilityRole="button"
        >
          <Icon name="coins" size={20} strokeWidth={1.8} color={colors.text} />
          <Text style={styles.bankText}>Withdrawal Requests</Text>
          <Icon name="chevronRight" size={18} strokeWidth={2.2} color={colors.text} />
        </Pressable>
        {earnings && (
          <Text style={styles.consultCount}>
            {earnings.consultations_this_month} consultation{earnings.consultations_this_month === 1 ? '' : 's'} this
            month
          </Text>
        )}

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
  summary: {
    flexDirection: 'row',
    marginTop: 14,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  summaryItem: { flex: 1, alignItems: 'center', paddingHorizontal: 6 },
  summaryValue: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
  summaryLabel: { marginTop: 3, fontFamily: fonts.medium, fontSize: 11, color: colors.textSoft },
  bank: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  bankText: { flex: 1, fontFamily: fonts.semiBold, fontSize: 13.5, color: colors.text },
  bankLink: { fontFamily: fonts.bold, fontSize: 13, color: colors.primary },
  consultCount: { marginTop: 10, fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted, textAlign: 'center' },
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

import React, { useState } from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import { KeyboardAwareScrollView, KeyboardToolbar } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorMessage, isApiError } from '../api/client';
import { setBank } from '../api/dietitian';
import { appAlert } from '../components/AppAlert';
import Icon from '../components/Icon';
import InputField from '../components/InputField';
import PrimaryButton from '../components/PrimaryButton';
import ScreenHeader from '../components/ScreenHeader';
import { usePractice } from '../context/PracticeContext';
import { useSession } from '../context/SessionContext';
import { ScreenProps } from '../navigation/types';
import { colors, fonts } from '../theme';

// Where withdrawals are paid (PUT /me/bank). The server only returns the last 4 digits.
export default function BankDetailsScreen({ navigation }: ScreenProps<'BankDetails'>) {
  const insets = useSafeAreaInsets();
  const { user, setUser } = useSession();
  const { refreshEarnings } = usePractice();
  const current = user?.bank;
  const [bankName, setBankName] = useState(current?.bank_name ?? '');
  const [accountName, setAccountName] = useState(current?.account_name ?? user?.profile.full_name ?? '');
  const [accountNumber, setAccountNumber] = useState('');
  const [saving, setSaving] = useState(false);

  const valid = bankName.trim().length > 1 && accountName.trim().length > 1 && accountNumber.length >= 6;

  const save = async () => {
    if (!valid || saving) {
      return;
    }
    setSaving(true);
    try {
      const res = await setBank({
        bank_name: bankName.trim(),
        account_name: accountName.trim(),
        account_number: accountNumber,
      });
      setUser(res.user);
      refreshEarnings().catch(() => {});
      appAlert('Bank details saved', 'Your withdrawals will be paid to this account.', [
        { text: 'Done', onPress: () => navigation.goBack() },
      ], { tone: 'success', icon: 'wallet' });
    } catch (e) {
      const msg = isApiError(e) ? Object.values(e.errors)[0]?.[0] ?? e.message : errorMessage(e);
      appAlert('Could not save bank details', msg, undefined, { tone: 'warning' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title="Bank Details" onBack={() => navigation.goBack()} />

      <KeyboardAwareScrollView
        style={styles.flex}
        contentContainerStyle={styles.body}
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {current ? (
          <View style={styles.current}>
            <Icon name="wallet" size={22} strokeWidth={1.8} color={colors.primary} />
            <View style={styles.flex}>
              <Text style={styles.currentTitle}>{current.bank_name}</Text>
              <Text style={styles.currentSub}>
                {current.account_name} · ••••{current.account_last4}
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.notice}>
            <Icon name="info" size={20} strokeWidth={1.8} color={colors.text} />
            <Text style={styles.noticeText}>Add a bank account to withdraw your earnings.</Text>
          </View>
        )}

        <Text style={styles.section}>{current ? 'Change Bank Account' : 'Bank Account'}</Text>
        <View style={styles.fields}>
          <InputField
            icon="wallet"
            placeholder="Bank name (e.g. Maybank)"
            value={bankName}
            onChangeText={setBankName}
            autoCapitalize="words"
          />
          <InputField
            icon="user"
            placeholder="Account holder name"
            value={accountName}
            onChangeText={setAccountName}
            autoCapitalize="words"
          />
          <InputField
            icon="creditCard"
            placeholder={current ? `Account number (••••${current.account_last4})` : 'Account number'}
            value={accountNumber}
            onChangeText={v => setAccountNumber(v.replace(/[^0-9]/g, '').slice(0, 20))}
            keyboardType="number-pad"
          />
        </View>
        <Text style={styles.hint}>The account holder name should match your registered name.</Text>
      </KeyboardAwareScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <PrimaryButton title="Save Bank Details" onPress={save} disabled={!valid} loading={saving} />
      </View>
      <KeyboardToolbar />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  body: { paddingHorizontal: 17, paddingTop: 8, paddingBottom: 24 },
  current: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 14,
    backgroundColor: colors.limeTint,
  },
  currentTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.primary },
  currentSub: { marginTop: 3, fontFamily: fonts.medium, fontSize: 13, color: colors.textSoft },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#FDF1D6',
  },
  noticeText: { flex: 1, fontFamily: fonts.semiBold, fontSize: 13, color: colors.text },
  section: { marginTop: 22, marginBottom: 12, fontFamily: fonts.bold, fontSize: 15.5, color: colors.primary },
  fields: { gap: 12 },
  hint: { marginTop: 10, fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted },
  footer: { paddingHorizontal: 17, paddingTop: 8 },
});

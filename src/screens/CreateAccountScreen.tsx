import React, { useState } from 'react';
import {
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView } from 'react-native-safe-area-context';
import { errorMessage } from '../api/client';
import { sendOtp as requestOtp } from '../api/dietitian';
import { appAlert } from '../components/AppAlert';
import { AppleLogo, CheckBadge, GoogleLogo } from '../components/Icon';
import InputField from '../components/InputField';
import PrimaryButton from '../components/PrimaryButton';
import { useRegistration } from '../context/RegistrationContext';
import { ScreenProps } from '../navigation/types';
import { colors, fonts, radius, spacing } from '../theme';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9\s-]{9,15}$/;

/** The API wants mobiles in E.164 — "012-345 6789" → "+60123456789" (Malaysia). */
function toE164(phone: string) {
  const digits = phone.replace(/[^0-9]/g, '');
  if (phone.trim().startsWith('+') || digits.startsWith('60')) {
    return `+${digits}`;
  }
  return `+60${digits.replace(/^0/, '')}`;
}

export default function CreateAccountScreen({
  navigation,
}: ScreenProps<'CreateAccount'>) {
  const { update } = useRegistration();
  const [contact, setContact] = useState('');
  const [sending, setSending] = useState(false);

  const value = contact.trim();
  const isEmail = /[a-z@]/i.test(value);
  const valid = isEmail ? EMAIL_RE.test(value) : PHONE_RE.test(value);

  const sendOtp = async () => {
    if (sending) {
      return;
    }
    setSending(true);
    try {
      const res = await requestOtp(isEmail ? value.toLowerCase() : toE164(value));
      update({ contact: res.contact });
      navigation.navigate('VerifyOtp', { contact: res.contact, debugOtp: res.debug_otp });
    } catch (e) {
      appAlert('Could not send the code', errorMessage(e), undefined, { tone: 'warning' });
    } finally {
      setSending(false);
    }
  };

  // TODO: the dietitian API has no Google / Apple sign-in endpoint yet
  const socialSignIn = (provider: 'google' | 'apple') =>
    appAlert(
      `${provider === 'google' ? 'Google' : 'Apple'} sign-in is coming soon`,
      'Please continue with your mobile number or email for now.',
    );

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.flex}>
        {/* Keeps the input + Send OTP visible above the keyboard */}
        <KeyboardAwareScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          bottomOffset={110}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>
            Join MyDietitian and start your{'\n'}health journey today
          </Text>

          <InputField
            icon={isEmail ? 'mail' : 'phone'}
            placeholder="Enter Mobile Number / Email"
            value={contact}
            onChangeText={setContact}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType={isEmail ? 'email-address' : 'default'}
            textContentType="username"
            returnKeyType="send"
            onSubmitEditing={() => valid && sendOtp()}
          />
          <View style={styles.hint}>
            <CheckBadge size={18} />
            <Text style={styles.hintText}>we’ll send you a verification code</Text>
          </View>

          <PrimaryButton
            title="Send OTP"
            onPress={sendOtp}
            disabled={!valid}
            loading={sending}
            style={styles.sendBtn}
          />

          <View style={styles.dividerRow}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>or Signup with</Text>
            <View style={styles.divider} />
          </View>

          <View style={styles.socialRow}>
            <Pressable style={styles.social} onPress={() => socialSignIn('google')}>
              <GoogleLogo size={20} />
              <Text style={styles.socialText}>Google</Text>
            </Pressable>
            <Pressable style={styles.social} onPress={() => socialSignIn('apple')}>
              <AppleLogo size={22} />
              <Text style={styles.socialText}>Apple</Text>
            </Pressable>
          </View>
        </KeyboardAwareScrollView>

        <Text style={styles.footer}>
          Already have an account?{' '}
          {/* the same OTP flow signs existing dietitians in */}
          <Text style={styles.footerLink} onPress={() => valid && sendOtp()}>
            Log In
          </Text>
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing.screen, paddingTop: 72 },
  title: {
    fontFamily: fonts.heading,
    fontSize: 28,
    color: colors.primary,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  subtitle: {
    marginTop: 6,
    marginBottom: 44,
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 21,
    color: colors.textBody,
    textAlign: 'center',
  },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  hintText: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.textMuted },
  sendBtn: { marginTop: 28 },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 28,
    marginBottom: 32,
  },
  divider: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  socialRow: { flexDirection: 'row', gap: 10 },
  social: {
    flex: 1,
    height: 46,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  socialText: { fontFamily: fonts.medium, fontSize: 15, color: colors.text },
  footer: {
    textAlign: 'center',
    paddingVertical: 16,
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.text,
  },
  footerLink: { fontFamily: fonts.bold },
});

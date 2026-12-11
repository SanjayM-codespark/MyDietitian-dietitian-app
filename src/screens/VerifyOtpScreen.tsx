import React, { useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorMessage } from '../api/client';
import { resendOtp, verifyOtp } from '../api/dietitian';
import { appAlert } from '../components/AppAlert';
import OnboardingHeader from '../components/OnboardingHeader';
import PrimaryButton from '../components/PrimaryButton';
import { routeForStep, useSession } from '../context/SessionContext';
import { ScreenProps } from '../navigation/types';
import { colors, fonts, radius, spacing } from '../theme';

// Not in the Figma prototype — the same OTP step as the patient app.
const LENGTH = 6;
const RESEND_SECONDS = 30;

const deviceName = () =>
  Platform.OS === 'android' ? String((Platform.constants as { Model?: string }).Model ?? 'Android') : 'iPhone';

export default function VerifyOtpScreen({
  navigation,
  route,
}: ScreenProps<'VerifyOtp'>) {
  const { contact, debugOtp } = route.params;
  const { signIn } = useSession();
  // test servers return the code — prefill it in development builds only
  const [code, setCode] = useState(__DEV__ && debugOtp ? debugOtp : '');
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const inputRef = useRef<TextInput>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (seconds <= 0) {
      return;
    }
    const t = setTimeout(() => setSeconds(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  const verify = async () => {
    if (verifying) {
      return;
    }
    setVerifying(true);
    setError(null);
    try {
      const res = await verifyOtp(contact, code, deviceName());
      await signIn(res.token, res.user);
      // new accounts start registration; approved ones go to the dashboard
      navigation.reset({ index: 0, routes: [{ name: routeForStep(res.next_step) }] });
    } catch (e) {
      setError(errorMessage(e));
      setCode('');
      inputRef.current?.focus();
    } finally {
      setVerifying(false);
    }
  };

  const resend = async () => {
    setCode('');
    setError(null);
    setSeconds(RESEND_SECONDS);
    try {
      const res = await resendOtp(contact);
      if (__DEV__ && res.debug_otp) {
        setCode(res.debug_otp);
      }
    } catch (e) {
      setSeconds(0);
      appAlert('Could not resend the code', errorMessage(e), undefined, { tone: 'warning' });
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.flex}>
        <OnboardingHeader
          title="Verify OTP"
          subtitle={`Enter the ${LENGTH}-digit code sent to ${contact}`}
        />

        <Pressable style={styles.boxes} onPress={() => inputRef.current?.focus()}>
          {Array.from({ length: LENGTH }).map((_, i) => {
            const active = i === code.length;
            return (
              <View
                key={i}
                style={[
                  styles.box,
                  !!code[i] && styles.boxFilled,
                  active && styles.boxActive,
                ]}
              >
                <Text style={styles.digit}>{code[i] ?? ''}</Text>
              </View>
            );
          })}
        </Pressable>
        <TextInput
          ref={inputRef}
          value={code}
          onChangeText={v => {
            setError(null);
            setCode(v.replace(/\D/g, '').slice(0, LENGTH));
          }}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          autoFocus
          maxLength={LENGTH}
          style={styles.hiddenInput}
        />

        {!!error && <Text style={styles.error}>{error}</Text>}

        <View style={styles.resendRow}>
          <Text style={styles.resendText}>Didn’t receive the code? </Text>
          {seconds > 0 ? (
            <Text style={styles.resendTimer}>
              Resend in 0:{String(seconds).padStart(2, '0')}
            </Text>
          ) : (
            <Text style={styles.resendLink} onPress={resend}>
              Resend
            </Text>
          )}
        </View>

        <View style={styles.flex} />
        {/* Number pad has no return key — keep Verify riding above it */}
        <KeyboardStickyView
          offset={{ opened: insets.bottom - 12 }}
          style={styles.footer}
        >
          <PrimaryButton
            title="Verify"
            withArrow
            disabled={code.length !== LENGTH}
            loading={verifying}
            onPress={verify}
          />
        </KeyboardStickyView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  boxes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screen,
    marginTop: 8,
  },
  box: {
    width: 50,
    height: 58,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxFilled: { borderColor: colors.borderStrong },
  boxActive: { borderColor: colors.primary, borderWidth: 1.5 },
  digit: { fontFamily: fonts.heading, fontSize: 22, color: colors.text },
  hiddenInput: { position: 'absolute', opacity: 0, height: 1, width: 1 },
  error: {
    marginTop: 14,
    paddingHorizontal: spacing.screen,
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.danger,
    textAlign: 'center',
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
  },
  resendText: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  resendTimer: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textSoft },
  resendLink: { fontFamily: fonts.bold, fontSize: 14, color: colors.primary },
  footer: {
    paddingHorizontal: spacing.screen,
    paddingBottom: Platform.OS === 'android' ? 16 : 4,
  },
});

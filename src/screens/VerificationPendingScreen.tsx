import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { errorMessage } from '../api/client';
import { getVerification } from '../api/dietitian';
import { appAlert } from '../components/AppAlert';
import { useSession } from '../context/SessionContext';
import { ScreenProps } from '../navigation/types';
import { colors, fonts, spacing } from '../theme';

// animated "waiting" hand (GIF plays on its own; Android needs fresco animated-gif, see android/app/build.gradle)
const ILLUSTRATION = require('../assets/images/verification/waiting_hand.gif');

const POLL_MS = 30 * 1000;

// End of sign-up: the account waits for admin approval (GET /me/verification,
// checked on open, every 30 s and on "Check Status").
export default function VerificationPendingScreen({ navigation }: ScreenProps<'VerificationPending'>) {
  const { user, refreshUser } = useSession();
  const [rejection, setRejection] = useState<string | null>(
    user?.verification.status === 'rejected' ? user.verification.rejection_reason ?? '' : null,
  );
  const [checking, setChecking] = useState(false);

  const check = useCallback(
    async (manual: boolean) => {
      if (manual) {
        setChecking(true);
      }
      try {
        const { verification, next_step } = await getVerification();
        if (next_step === 'dashboard') {
          await refreshUser();
          navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
        } else if (verification.status === 'rejected') {
          setRejection(verification.rejection_reason ?? '');
        } else {
          setRejection(null);
          if (manual) {
            appAlert('Still under review', 'Our team is reviewing your details. We’ll notify you once it’s done.');
          }
        }
      } catch (e) {
        if (manual) {
          appAlert('Could not check the status', errorMessage(e), undefined, { tone: 'warning' });
        }
      } finally {
        setChecking(false);
      }
    },
    [navigation, refreshUser],
  );

  useEffect(() => {
    check(false);
    const t = setInterval(() => check(false), POLL_MS);
    return () => clearInterval(t);
  }, [check]);

  const checkStatus = () => check(true);

  const enter = useRef(new Animated.Value(0)).current;
  const halo = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const rings = Animated.loop(
      Animated.timing(halo, { toValue: 1, duration: 2200, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    );
    Animated.spring(enter, { toValue: 1, friction: 6, tension: 70, useNativeDriver: true }).start();
    rings.start();
    return () => rings.stop();
  }, [enter, halo]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.content}>
        <View style={styles.artBox}>
          {/* soft rings pulse out behind the hand while the review is pending */}
          {[0, 1].map(r => {
            const t = Animated.modulo(Animated.add(halo, r * 0.5), 1);
            return (
              <Animated.View
                key={r}
                style={[
                  styles.ring,
                  {
                    opacity: t.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.55, 0] }),
                    transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.35] }) }],
                  },
                ]}
              />
            );
          })}
          <View style={styles.disc} />
          <Animated.Image
            source={ILLUSTRATION}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
            style={[
              styles.art,
              {
                opacity: enter,
                transform: [{ scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
              },
            ]}
          />
        </View>
        {rejection != null ? (
          <>
            <Text style={styles.title} accessibilityRole="header">
              Verification{'\n'}Needs Attention
            </Text>
            <Text style={styles.body}>Our team couldn’t approve your registration yet.</Text>
            <View style={[styles.note, styles.noteRejected]}>
              <Text style={[styles.noteText, styles.noteTextRejected]}>
                {rejection || 'Please check your documents and details, then submit again.'}
              </Text>
            </View>
            <Pressable
              onPress={() => navigation.navigate('IdentityVerification')}
              hitSlop={10}
              style={styles.check}
              accessibilityRole="button"
            >
              <Text style={styles.checkText}>Update & Resubmit</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.title} accessibilityRole="header">
              Consultant Verification{'\n'}in Progress
            </Text>
            <Text style={styles.body}>
              We’ve received your registration and documents. Our team is currently reviewing your details.
              We’ll notify you once your consultant account is approved.
            </Text>
            <View style={styles.note}>
              <Text style={styles.noteText}>You’ll get a notification once there’s an update on your verification.</Text>
            </View>
            <Pressable onPress={checkStatus} disabled={checking} hitSlop={10} style={styles.check} accessibilityRole="button">
              {checking ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <Text style={styles.checkText}>Check Status</Text>
              )}
            </Pressable>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, alignItems: 'center', paddingHorizontal: spacing.screen, paddingTop: 70 },
  artBox: { width: 260, height: 200, alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 2,
    borderColor: colors.lime,
  },
  disc: { position: 'absolute', width: 170, height: 170, borderRadius: 85, backgroundColor: '#EAF6DC' },
  art: { width: 230, height: 162 }, // GIF is 512×360
  title: {
    marginTop: 54,
    fontFamily: fonts.heading,
    fontSize: 26,
    lineHeight: 32,
    textAlign: 'center',
    color: colors.primary,
    letterSpacing: -0.3,
  },
  body: {
    marginTop: 10,
    fontFamily: fonts.regular,
    fontSize: 14.5,
    lineHeight: 21,
    textAlign: 'center',
    color: colors.textBody,
    paddingHorizontal: 8,
  },
  note: {
    alignSelf: 'stretch',
    marginTop: 48,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#EEF6E4',
  },
  check: { marginTop: 24 },
  checkText: { fontFamily: fonts.bold, fontSize: 14.5, color: colors.primary, textDecorationLine: 'underline' },
  noteText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, textAlign: 'center', color: colors.text },
  noteRejected: { backgroundColor: colors.dangerTint },
  noteTextRejected: { color: colors.danger, fontFamily: fonts.semiBold },
});

import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenProps } from '../navigation/types';
import { colors, fonts, spacing } from '../theme';

// animated "waiting" hand (GIF plays on its own; Android needs fresco animated-gif, see android/app/build.gradle)
const ILLUSTRATION = require('../assets/images/verification/waiting_hand.gif');

// End of sign-up: the account waits for admin approval.
// TODO: when approval arrives (push / polling the API), move on to the dashboard.
export default function VerificationPendingScreen({ navigation }: ScreenProps<'VerificationPending'>) {
  // TODO: ask the API for the real status; for now this approves the account so the app can be tried
  const checkStatus = () => navigation.reset({ index: 0, routes: [{ name: 'Main' }] });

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
        <Pressable onPress={checkStatus} hitSlop={10} style={styles.check} accessibilityRole="button">
          <Text style={styles.checkText}>Check Status</Text>
        </Pressable>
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
});

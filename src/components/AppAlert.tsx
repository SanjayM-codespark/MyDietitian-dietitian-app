import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
import Icon, { IconName } from './Icon';

/*
 * Branded replacement for React Native's Alert.alert.
 *
 *   appAlert('Log out?', 'You’ll need to sign in again.', [
 *     { text: 'Cancel', style: 'cancel' },
 *     { text: 'Log Out', style: 'destructive', onPress: logOut },
 *   ], { tone: 'danger', icon: 'logout' });
 *
 * Render <AlertHost /> once at the root of the app. Alerts raised while one is
 * showing wait their turn.
 */

export type AlertButton = {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
};

export type AlertTone = 'success' | 'info' | 'warning' | 'danger';

type AlertOptions = { tone?: AlertTone; icon?: IconName };

type AlertRequest = { title: string; message?: string; buttons: AlertButton[] } & AlertOptions;

const TONES: Record<AlertTone, { bg: string; fg: string; icon: IconName }> = {
  success: { bg: colors.limeTint, fg: colors.primary, icon: 'check' },
  info: { bg: colors.limeTint, fg: colors.primary, icon: 'info' },
  warning: { bg: colors.warningTint, fg: colors.warning, icon: 'info' },
  danger: { bg: colors.dangerTint, fg: colors.danger, icon: 'info' },
};

let enqueue: ((a: AlertRequest) => void) | null = null;
// alerts raised before the host mounts wait here
let early: AlertRequest[] = [];

export function appAlert(title: string, message?: string, buttons?: AlertButton[], options?: AlertOptions) {
  const request: AlertRequest = {
    title,
    message,
    buttons: buttons?.length ? buttons : [{ text: 'OK' }],
    // a destructive choice reads as a warning unless told otherwise
    tone: options?.tone ?? (buttons?.some(b => b.style === 'destructive') ? 'danger' : 'info'),
    icon: options?.icon,
  };
  if (enqueue) {
    enqueue(request);
  } else {
    early.push(request);
  }
}

export function AlertHost() {
  const [queue, setQueue] = useState<AlertRequest[]>([]);
  const [visible, setVisible] = useState(false);
  const anim = useRef(new Animated.Value(0)).current;
  const current = queue[0];

  useEffect(() => {
    enqueue = a => setQueue(q => [...q, a]);
    if (early.length) {
      const waiting = early;
      early = [];
      setQueue(q => [...q, ...waiting]);
    }
    return () => {
      enqueue = null;
    };
  }, []);

  // animate each alert in as it reaches the front of the queue
  useEffect(() => {
    if (!current) {
      return;
    }
    setVisible(true);
    anim.setValue(0);
    Animated.spring(anim, { toValue: 1, friction: 8, tension: 90, useNativeDriver: true }).start();
  }, [current, anim]);

  const close = (button?: AlertButton) => {
    Animated.timing(anim, {
      toValue: 0,
      duration: 150,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(() => {
      setVisible(false);
      setQueue(q => q.slice(1));
      button?.onPress?.();
    });
  };

  if (!current) {
    return null;
  }

  const tone = TONES[current.tone ?? 'info'];
  const cancel = current.buttons.find(b => b.style === 'cancel');
  const sideBySide = current.buttons.length === 2;

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent onRequestClose={() => close(cancel)}>
      <Animated.View style={[styles.backdrop, { opacity: anim }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={cancel ? () => close(cancel) : undefined} />
      </Animated.View>

      <View style={styles.center} pointerEvents="box-none">
        <Animated.View
          style={[
            styles.card,
            {
              opacity: anim,
              transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] }) }],
            },
          ]}
          accessibilityViewIsModal
          accessibilityRole="alert"
        >
          <View style={[styles.badge, { backgroundColor: tone.bg }]}>
            <Icon name={current.icon ?? tone.icon} size={28} strokeWidth={2.4} color={tone.fg} />
          </View>
          <Text style={styles.title}>{current.title}</Text>
          {!!current.message && <Text style={styles.message}>{current.message}</Text>}

          <View style={[styles.buttons, sideBySide && styles.buttonsRow]}>
            {/* cancel first (left / top), the main action last */}
            {[...current.buttons]
              .sort((a, b) => (a.style === 'cancel' ? -1 : 0) - (b.style === 'cancel' ? -1 : 0))
              .map(b => {
                const isCancel = b.style === 'cancel';
                const isDanger = b.style === 'destructive';
                return (
                  <Pressable
                    key={b.text}
                    onPress={() => close(b)}
                    style={({ pressed }) => [
                      styles.button,
                      sideBySide && styles.buttonFlex,
                      isCancel ? styles.cancel : isDanger ? styles.danger : styles.primary,
                      pressed && styles.pressed,
                    ]}
                    accessibilityRole="button"
                  >
                    <Text
                      style={[styles.buttonText, isCancel ? styles.cancelText : styles.primaryText]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.8}
                    >
                      {b.text}
                    </Text>
                  </Pressable>
                );
              })}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0, 20, 10, 0.5)' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  card: {
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 20,
    borderRadius: 24,
    backgroundColor: colors.surface,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  badge: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  title: {
    marginTop: 16,
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 19,
    lineHeight: 24,
    color: colors.primary,
  },
  message: {
    marginTop: 8,
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textBody,
  },
  buttons: { alignSelf: 'stretch', gap: 10, marginTop: 22 },
  buttonsRow: { flexDirection: 'row' },
  button: { height: 50, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  buttonFlex: { flex: 1 },
  primary: { backgroundColor: colors.primary },
  danger: { backgroundColor: colors.danger },
  cancel: { borderWidth: 1.5, borderColor: colors.primary, backgroundColor: colors.surface },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  buttonText: { fontFamily: fonts.bold, fontSize: 15 },
  primaryText: { color: colors.white },
  cancelText: { color: colors.primary },
});

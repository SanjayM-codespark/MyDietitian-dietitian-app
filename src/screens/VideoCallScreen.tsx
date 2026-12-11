import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import Icon, { IconName } from '../components/Icon';
import { usePractice } from '../context/PracticeContext';
import { errorMessage } from '../api/client';
import { imageFrom } from '../api/mappers';
import { appAlert } from '../components/AppAlert';
import { useSession } from '../context/SessionContext';
import { ScreenProps } from '../navigation/types';
import { colors, fonts } from '../theme';

// TODO: real video. This screen is the UI only — the patient's "video" is
// their photo and the self-view is the dietitian's profile photo. Plug in a
// video SDK (Agora / LiveKit / Stream …) for the actual streams.
const CONNECT_MS = 1500;

const pad = (n: number) => String(n).padStart(2, '0');
const clock = (s: number) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;

function ControlButton({
  icon,
  label,
  onPress,
  bg = colors.white,
  fg = colors.primary,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  bg?: string;
  fg?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.control, { backgroundColor: bg }, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Icon name={icon} size={24} strokeWidth={2} color={fg} />
    </Pressable>
  );
}

export default function VideoCallScreen({ navigation, route }: ScreenProps<'VideoCall'>) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { getAppointment, complete } = usePractice();
  const { user } = useSession();
  const self = imageFrom(user?.avatar_url); // TODO: the dietitian's own camera
  const [ending, setEnding] = useState(false);
  const b = getAppointment(route.params.appointmentId);

  const [connected, setConnected] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [cameraOn, setCameraOn] = useState(true);
  const flip = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  // "connecting…" for a moment, then the call timer runs
  useEffect(() => {
    const t = setTimeout(() => setConnected(true), CONNECT_MS);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!connected) {
      return;
    }
    const id = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(id);
  }, [connected]);

  // blinking "live" dot
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  if (!b) {
    return (
      <View style={[styles.root, styles.missing]}>
        <Text style={styles.name}>This consultation could not be found.</Text>
      </View>
    );
  }

  const patient = b.patient;
  // TODO: export a full-size photo — the patient's avatar is the best we have
  const remote = patient.avatar;

  const flipCamera = () => {
    Animated.timing(flip, { toValue: 1, duration: 420, useNativeDriver: true }).start(() => flip.setValue(0));
  };

  // POST /complete marks the consultation done; then straight to the note
  const endCall = async () => {
    if (ending) {
      return;
    }
    setEnding(true);
    try {
      await complete(b.id, seconds);
      navigation.replace('DietitianNote', { appointmentId: b.id });
    } catch (e) {
      // e.g. "This consultation has not started yet."
      appAlert('Call ended', errorMessage(e), [{ text: 'OK', onPress: () => navigation.goBack() }], { tone: 'warning' });
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* the patient (remote video) */}
      <Image source={remote} style={[styles.remote, { width, height }]} resizeMode="cover" />

      {/* bottom shade so the name, timer and controls stay readable */}
      <Svg width={width} height={height * 0.45} style={styles.shade} pointerEvents="none">
        <Defs>
          <LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000" stopOpacity={0.7} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={height * 0.45} fill="url(#shade)" />
      </Svg>

      {/* self view */}
      <Animated.View
        style={[
          styles.self,
          {
            top: insets.top + 12,
            transform: [
              { perspective: 800 },
              { rotateY: flip.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
            ],
          },
        ]}
      >
        {cameraOn ? (
          <Image source={self} style={styles.selfImg} resizeMode="cover" />
        ) : (
          <View style={[styles.selfImg, styles.selfOff]}>
            <Icon name="videoOff" size={26} strokeWidth={1.8} color={colors.white} />
            <Text style={styles.selfOffText}>Camera off</Text>
          </View>
        )}
        <View style={[styles.audioBadge, muted && styles.audioBadgeMuted]}>
          {muted ? (
            <Icon name="micOff" size={12} strokeWidth={2.2} color={colors.white} />
          ) : (
            <View style={styles.bars}>
              {[6, 10, 7].map((h, i) => (
                <View key={i} style={[styles.bar, { height: h }]} />
              ))}
            </View>
          )}
        </View>
      </Animated.View>

      {/* name + timer + controls */}
      <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <Text style={styles.name} numberOfLines={1}>
          {patient.name}
        </Text>
        <View style={styles.timerRow}>
          {connected && <Animated.View style={[styles.liveDot, { opacity: pulse }]} />}
          <Text style={styles.timer}>{connected ? clock(seconds) : 'Connecting…'}</Text>
        </View>

        <View style={styles.controls}>
          <ControlButton
            icon={muted ? 'micOff' : 'mic'}
            label={muted ? 'Unmute' : 'Mute'}
            onPress={() => setMuted(m => !m)}
            bg={muted ? colors.primary : colors.white}
            fg={muted ? colors.white : colors.primary}
          />
          <ControlButton
            icon={cameraOn ? 'video' : 'videoOff'}
            label={cameraOn ? 'Turn camera off' : 'Turn camera on'}
            onPress={() => setCameraOn(c => !c)}
            bg={cameraOn ? colors.white : colors.primary}
            fg={cameraOn ? colors.primary : colors.white}
          />
          <ControlButton icon="phoneDown" label="End call" onPress={endCall} bg={colors.danger} fg={colors.white} />
          <ControlButton icon="cameraFlip" label="Switch camera" onPress={flipCamera} />
        </View>
      </View>
    </View>
  );
}

const CONTROL = 58;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#E4E8E3' }, // light backdrop behind the cut-out photo
  missing: { alignItems: 'center', justifyContent: 'center' },
  remote: { position: 'absolute', left: 0, top: 0 },
  shade: { position: 'absolute', left: 0, bottom: 0 },
  self: {
    position: 'absolute',
    right: 16,
    width: 108,
    height: 150,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.white,
    backgroundColor: '#2A302C',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  selfImg: { width: '100%', height: '100%', borderRadius: 14 },
  selfOff: { alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#2A302C' },
  selfOffText: { fontFamily: fonts.medium, fontSize: 11, color: 'rgba(255,255,255,0.8)' },
  audioBadge: {
    position: 'absolute',
    bottom: -11,
    alignSelf: 'center',
    width: 34,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.white,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioBadgeMuted: { backgroundColor: colors.danger },
  bars: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  bar: { width: 2.5, borderRadius: 2, backgroundColor: colors.white },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingHorizontal: 16 },
  name: { fontFamily: fonts.bold, fontSize: 22, color: colors.white },
  timerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.danger },
  timer: { fontFamily: fonts.semiBold, fontSize: 17, color: colors.white },
  controls: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    marginTop: 22,
  },
  control: {
    width: CONTROL,
    height: CONTROL,
    borderRadius: CONTROL / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.8, transform: [{ scale: 0.95 }] },
});

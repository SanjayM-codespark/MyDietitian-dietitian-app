import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  ImageSourcePropType,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Circle, Defs, Line, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { PATIENTS } from '../data/practice';
import { ScreenProps } from '../navigation/types';
import { colors, fonts } from '../theme';

/*
 * "Patient connect" — the dietitian app's intro (the patient app has the
 * healthy plate):
 * 1. the leaf hub pops in at the centre
 * 2. patients float in from around the screen; dotted lines reach out from the
 *    hub to each of them
 * 3. glowing pulses travel along the lines into the hub
 * 4. everyone gathers into the hub, which carries the wordmark,
 *    "FOR DIETITIANS" and the tagline → Onboarding
 *
 * Background matches the native launch screen (#002C17) for a seamless start.
 */

type Node = { x: number; y: number; size: number; photo?: ImageSourcePropType; initials?: string; tint?: string };

// positions relative to the hub, designed on a 390pt-wide screen
const NODES: Node[] = [
  { x: -118, y: -160, size: 62, photo: PATIENTS[1].avatar },
  { x: 112, y: -178, size: 54, initials: 'SK', tint: '#F2C14E' },
  { x: -150, y: 8, size: 54, photo: PATIENTS[0].avatar },
  { x: 148, y: -12, size: 62, photo: PATIENTS[3].avatar },
  { x: -104, y: 172, size: 52, initials: 'RA', tint: '#F08A5D' },
  { x: 118, y: 160, size: 60, photo: PATIENTS[2].avatar },
];

const HUB = 84;

const AnimatedLine = Animated.createAnimatedComponent(Line);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export default function SplashScreen({ navigation }: ScreenProps<'Splash'>) {
  const { width, height } = useWindowDimensions();
  const k = Math.min(width / 390, 1.15);
  const cx = width / 2;
  const cy = height * 0.44;

  const hub = useRef(new Animated.Value(0)).current;
  const halo = useRef(new Animated.Value(0)).current;
  const enter = useRef(NODES.map(() => new Animated.Value(0))).current;
  const reach = useRef(NODES.map(() => new Animated.Value(0))).current; // JS: line end
  const pulse = useRef(NODES.map(() => new Animated.Value(0))).current; // JS: dot along line
  const gather = useRef(new Animated.Value(0)).current; // native: nodes fly in
  const retract = useRef(new Animated.Value(0)).current; // JS: lines shrink back
  const word = useRef(new Animated.Value(0)).current;
  const pill = useRef(new Animated.Value(0)).current;
  const tagline = useRef(new Animated.Value(0)).current;
  const outro = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const out = Easing.out(Easing.cubic);
    const glow = Animated.loop(
      Animated.timing(halo, { toValue: 1, duration: 1300, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    );

    const anim = Animated.sequence([
      Animated.delay(150),
      // 1. hub
      Animated.spring(hub, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }),
      // 2. patients float in, lines reach out to them
      Animated.parallel([
        Animated.stagger(
          90,
          enter.map(v => Animated.timing(v, { toValue: 1, duration: 620, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true })),
        ),
        Animated.sequence([
          Animated.delay(250),
          Animated.stagger(
            90,
            reach.map(v => Animated.timing(v, { toValue: 1, duration: 420, easing: out, useNativeDriver: false })),
          ),
        ]),
      ]),
      // 3. pulses travel into the hub
      Animated.stagger(
        70,
        pulse.map(v => Animated.timing(v, { toValue: 1, duration: 520, easing: Easing.in(Easing.quad), useNativeDriver: false })),
      ),
      Animated.delay(150),
      // 4. everyone gathers into the hub, wordmark rises
      Animated.parallel([
        Animated.timing(gather, { toValue: 1, duration: 520, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
        Animated.timing(retract, { toValue: 1, duration: 420, easing: Easing.in(Easing.cubic), useNativeDriver: false }),
        Animated.timing(word, { toValue: 1, duration: 460, delay: 380, easing: out, useNativeDriver: true }),
        Animated.timing(pill, { toValue: 1, duration: 360, delay: 560, easing: Easing.out(Easing.back(1.8)), useNativeDriver: true }),
        Animated.timing(tagline, { toValue: 1, duration: 420, delay: 700, easing: out, useNativeDriver: true }),
      ]),
      Animated.delay(700),
      Animated.timing(outro, { toValue: 1, duration: 320, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]);

    glow.start();
    anim.start(({ finished }) => finished && navigation.replace('Onboarding'));
    return () => {
      anim.stop();
      glow.stop();
    };
  }, [hub, halo, enter, reach, pulse, gather, retract, word, pill, tagline, outro, navigation]);

  const fade = outro.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const rise = (v: Animated.Value, by: number) => ({
    opacity: v,
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [by, 0] }) }],
  });
  const keep = retract.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade }]}>
        {/* background + connection lines + travelling pulses */}
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id="bg" cx="50%" cy="44%" r="70%">
              <Stop offset="0" stopColor="#0C4A2A" />
              <Stop offset="1" stopColor={colors.primary} />
            </RadialGradient>
          </Defs>
          <Rect x={0} y={0} width={width} height={height} fill="url(#bg)" />
          {NODES.map((n, i) => {
            const tx = cx + n.x * k;
            const ty = cy + n.y * k;
            // the line reaches out (reach) and later shrinks back toward the hub (retract)
            const t = Animated.multiply(reach[i], keep);
            return (
              <React.Fragment key={i}>
                <AnimatedLine
                  x1={cx}
                  y1={cy}
                  x2={t.interpolate({ inputRange: [0, 1], outputRange: [cx, tx] })}
                  y2={t.interpolate({ inputRange: [0, 1], outputRange: [cy, ty] })}
                  stroke={colors.lime}
                  strokeOpacity={0.55}
                  strokeWidth={2}
                  strokeDasharray="2 7"
                  strokeLinecap="round"
                />
                <AnimatedCircle
                  cx={pulse[i].interpolate({ inputRange: [0, 1], outputRange: [tx, cx] })}
                  cy={pulse[i].interpolate({ inputRange: [0, 1], outputRange: [ty, cy] })}
                  r={5}
                  fill={colors.lime}
                  opacity={pulse[i].interpolate({ inputRange: [0, 0.05, 0.9, 1], outputRange: [0, 1, 1, 0] })}
                />
              </React.Fragment>
            );
          })}
        </Svg>

        {/* patients */}
        {NODES.map((n, i) => {
          const x = n.x * k;
          const y = n.y * k;
          return (
            <Animated.View
              key={i}
              style={[
                styles.node,
                {
                  width: n.size,
                  height: n.size,
                  borderRadius: n.size / 2,
                  left: cx - n.size / 2 + x,
                  top: cy - n.size / 2 + y,
                  opacity: Animated.multiply(
                    enter[i].interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
                    gather.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
                  ),
                  transform: [
                    {
                      translateX: Animated.add(
                        enter[i].interpolate({ inputRange: [0, 1], outputRange: [x * 1.5, 0] }),
                        gather.interpolate({ inputRange: [0, 1], outputRange: [0, -x] }),
                      ),
                    },
                    {
                      translateY: Animated.add(
                        enter[i].interpolate({ inputRange: [0, 1], outputRange: [y * 1.5, 0] }),
                        gather.interpolate({ inputRange: [0, 1], outputRange: [0, -y] }),
                      ),
                    },
                    {
                      scale: Animated.multiply(
                        enter[i].interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }),
                        gather.interpolate({ inputRange: [0, 1], outputRange: [1, 0.3] }),
                      ),
                    },
                  ],
                },
              ]}
            >
              {n.photo ? (
                <Image source={n.photo} style={styles.photo} />
              ) : (
                <View style={[styles.photo, styles.initials, { backgroundColor: n.tint }]}>
                  <Text style={styles.initialsText}>{n.initials}</Text>
                </View>
              )}
            </Animated.View>
          );
        })}

        {/* hub + wordmark */}
        <View style={[styles.hubWrap, { top: cy - HUB / 2 }]} pointerEvents="none">
          <View style={styles.hubBox}>
            <Animated.View
              style={[
                styles.halo,
                {
                  opacity: Animated.multiply(hub, halo.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] })),
                  transform: [{ scale: halo.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9] }) }],
                },
              ]}
            />
            <Animated.View style={[styles.hub, { opacity: hub, transform: [{ scale: hub }] }]}>
              <Svg width={50} height={50} viewBox="0 0 64 64">
                <Path d="M10 54C10 26 26 10 56 9c-1 29-17 45-46 45z" fill={colors.primary} />
                <Path
                  d="M22 33l8 8 14-15"
                  stroke={colors.lime}
                  strokeWidth={5.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </Svg>
            </Animated.View>
          </View>

          <Animated.Text style={[styles.word, rise(word, 14)]}>
            My<Text style={styles.wordAccent}>Dietitian</Text>
          </Animated.Text>
          <Animated.View
            style={[
              styles.pill,
              { opacity: pill, transform: [{ scale: pill.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] },
            ]}
          >
            <Text style={styles.pillText}>FOR DIETITIANS</Text>
          </Animated.View>
          <Animated.Text style={[styles.tagline, rise(tagline, 8)]}>Your patients, all in one place</Animated.Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // must match the native launch screen colour exactly
  root: { flex: 1, backgroundColor: colors.primary, overflow: 'hidden' },
  node: {
    position: 'absolute',
    borderWidth: 2.5,
    borderColor: colors.white,
    overflow: 'hidden',
    backgroundColor: '#E6E7E5',
  },
  photo: { width: '100%', height: '100%' },
  initials: { alignItems: 'center', justifyContent: 'center' },
  initialsText: { fontFamily: fonts.bold, fontSize: 17, color: colors.white },
  hubWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  hubBox: { width: HUB, height: HUB, alignItems: 'center', justifyContent: 'center' },
  halo: {
    position: 'absolute',
    width: HUB,
    height: HUB,
    borderRadius: HUB / 2,
    borderWidth: 2,
    borderColor: colors.lime,
  },
  hub: {
    width: HUB,
    height: HUB,
    borderRadius: HUB / 2,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.lime,
    shadowOpacity: 0.5,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
  },
  word: { marginTop: 24, fontFamily: fonts.headingHeavy, fontSize: 34, letterSpacing: -0.5, color: colors.white },
  wordAccent: { color: colors.lime },
  pill: {
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.lime,
  },
  pillText: { fontFamily: fonts.bold, fontSize: 11.5, letterSpacing: 2.4, color: colors.primary },
  tagline: { marginTop: 14, fontFamily: fonts.medium, fontSize: 14, letterSpacing: 0.3, color: 'rgba(255,255,255,0.72)' },
});

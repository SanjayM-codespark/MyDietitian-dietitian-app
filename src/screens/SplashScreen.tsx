import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  StatusBar,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, {
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { routeForStep, useSession } from '../context/SessionContext';
import { ScreenProps } from '../navigation/types';
import { fonts } from '../theme';

/*
 * "Power on" — the MyDietitian mark assembles itself on white:
 * 1. the gradient ring draws round from its left end
 * 2. the stem drops into the gap like a power switch, sending out a pulse
 * 3. the leaf springs open on top
 * 4. the mark lifts and the wordmark rises in underneath → Onboarding, or
 *    straight back in (registration step / dashboard) when a session was saved
 *
 * Starts on the native launch screen colour (white) for a seamless handoff.
 */

const PURPLE = '#6408A6';
const BLUE = '#35A7FA';
const GREY = '#8A8F9C';

// the logo artwork's own coordinate space (matches the 1211×1500 source PNG)
const VB_W = 1211;
const VB_H = 1500;
const CX = 605;
const CY = 895;
const RING_R = 570;
const RING_W = 70;
// the ring stops 13.2° either side of 12 o'clock, leaving the gap for the stem
const GAP_X = RING_R * Math.sin((13.2 * Math.PI) / 180);
const GAP_Y = CY - RING_R * Math.cos((13.2 * Math.PI) / 180);
const RING_PATH = `M${CX - GAP_X} ${GAP_Y} A${RING_R} ${RING_R} 0 1 0 ${
  CX + GAP_X
} ${GAP_Y}`;
const RING_LEN = 2 * Math.PI * RING_R * ((360 - 26.4) / 360);
const STEM = { x: 603, top: 105, bottom: 733, w: 65 };
const LEAF = { x: 664, y: 0, w: 336, h: 284 }; // where leaf.png sits in the artwork
const STEM_DROP = 420;

const WORD_H = 50;
const TAG_H = 18;
const WORD_GAP = 22;
const BLOCK_H = WORD_GAP + WORD_H + 6 + TAG_H; // everything under the mark

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedLine = Animated.createAnimatedComponent(Line);

export default function SplashScreen({ navigation }: ScreenProps<'Splash'>) {
  const { width, height } = useWindowDimensions();
  const logoH = Math.min(height * 0.2, 180);
  const logoW = (logoH * VB_W) / VB_H;
  const k = logoH / VB_H; // artwork units → points

  // SVG props need the JS driver; everything else runs native
  const draw = useRef(new Animated.Value(0)).current;
  const drop = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const leaf = useRef(new Animated.Value(0)).current;
  const lift = useRef(new Animated.Value(0)).current;
  const word = useRef(new Animated.Value(0)).current;
  const tag = useRef(new Animated.Value(0)).current;
  const outro = useRef(new Animated.Value(0)).current;
  const [animDone, setAnimDone] = useState(false);
  const { status, user } = useSession();

  useEffect(() => {
    const js = { useNativeDriver: false };
    const native = { useNativeDriver: true };
    const anim = Animated.sequence([
      Animated.delay(150),
      Animated.parallel([
        Animated.timing(draw, {
          toValue: 1,
          duration: 950,
          easing: Easing.inOut(Easing.cubic),
          ...js,
        }),
        Animated.sequence([
          Animated.delay(650),
          Animated.timing(drop, {
            toValue: 1,
            duration: 420,
            easing: Easing.out(Easing.back(1.4)),
            ...js,
          }),
        ]),
      ]),
      Animated.parallel([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 700,
          easing: Easing.out(Easing.quad),
          ...native,
        }),
        Animated.timing(leaf, {
          toValue: 1,
          duration: 520,
          easing: Easing.out(Easing.back(2.4)),
          ...native,
        }),
      ]),
      Animated.delay(120),
      Animated.parallel([
        Animated.timing(lift, {
          toValue: 1,
          duration: 520,
          easing: Easing.inOut(Easing.cubic),
          ...native,
        }),
        Animated.sequence([
          Animated.delay(200),
          Animated.timing(word, {
            toValue: 1,
            duration: 420,
            easing: Easing.out(Easing.cubic),
            ...native,
          }),
        ]),
      ]),
      Animated.timing(tag, {
        toValue: 1,
        duration: 320,
        easing: Easing.out(Easing.quad),
        ...native,
      }),
      Animated.delay(800),
      Animated.timing(outro, {
        toValue: 1,
        duration: 300,
        easing: Easing.in(Easing.cubic),
        ...native,
      }),
    ]);
    anim.start(({ finished }) => finished && setAnimDone(true));
    return () => anim.stop();
  }, [draw, drop, pulse, leaf, lift, word, tag, outro]);

  // leave once the animation has played and the saved session is checked
  useEffect(() => {
    if (!animDone || status === 'loading') {
      return;
    }
    if (status === 'signedOut' || !user) {
      navigation.replace('Onboarding');
    } else {
      navigation.reset({ index: 0, routes: [{ name: routeForStep(user.next_step) }] });
    }
  }, [animDone, status, user, navigation]);

  const dy = drop.interpolate({
    inputRange: [0, 1],
    outputRange: [-STEM_DROP, 0],
  });
  const ringPx = RING_R * 2 * k;

  return (
    <View style={styles.root}>
      <StatusBar
        barStyle="dark-content"
        translucent
        backgroundColor="transparent"
      />

      <Animated.View
        style={[
          styles.centre,
          {
            top: (height - logoH) / 2,
            width,
            opacity: outro.interpolate({
              inputRange: [0, 1],
              outputRange: [1, 0],
            }),
            // the mark starts centred on screen, then rises to make room for the wordmark
            transform: [
              {
                translateY: lift.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -BLOCK_H / 2],
                }),
              },
            ],
          },
        ]}
      >
        <View style={{ width: logoW, height: logoH }}>
          {/* pulse sent out when the stem clicks into place */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pulse,
              {
                width: ringPx,
                height: ringPx,
                borderRadius: ringPx / 2,
                left: (CX - RING_R) * k,
                top: (CY - RING_R) * k,
                opacity: pulse.interpolate({
                  inputRange: [0, 0.1, 1],
                  outputRange: [0, 0.45, 0],
                }),
                transform: [
                  {
                    scale: pulse.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 1.55],
                    }),
                  },
                ],
              },
            ]}
          />

          <Svg width={logoW} height={logoH} viewBox={`0 0 ${VB_W} ${VB_H}`}>
            <Defs>
              <LinearGradient
                id="ring"
                x1="0"
                y1="0"
                x2={VB_W}
                y2="0"
                gradientUnits="userSpaceOnUse"
              >
                <Stop offset="0" stopColor={PURPLE} />
                <Stop offset="1" stopColor={BLUE} />
              </LinearGradient>
              <LinearGradient
                id="stem"
                x1={STEM.x - STEM.w / 2}
                y1="0"
                x2={STEM.x + STEM.w / 2}
                y2="0"
                gradientUnits="userSpaceOnUse"
              >
                <Stop offset="0" stopColor={PURPLE} />
                <Stop offset="1" stopColor={BLUE} />
              </LinearGradient>
            </Defs>
            <AnimatedPath
              d={RING_PATH}
              stroke="url(#ring)"
              strokeWidth={RING_W}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={[RING_LEN, RING_LEN]}
              strokeDashoffset={draw.interpolate({
                inputRange: [0, 1],
                outputRange: [RING_LEN, 0],
              })}
            />
            <AnimatedLine
              x1={STEM.x}
              x2={STEM.x}
              y1={Animated.add(dy, STEM.top)}
              y2={Animated.add(dy, STEM.bottom)}
              stroke="url(#stem)"
              strokeWidth={STEM.w}
              strokeLinecap="round"
              strokeOpacity={drop.interpolate({
                inputRange: [0, 0.3, 1],
                outputRange: [0, 1, 1],
              })}
            />
          </Svg>

          {/* the leaf unfurls from where it meets the stem */}
          <Animated.Image
            source={require('../assets/images/brand/leaf.png')}
            style={[
              styles.leaf,
              {
                left: LEAF.x * k,
                top: LEAF.y * k,
                width: LEAF.w * k,
                height: LEAF.h * k,
                opacity: leaf.interpolate({
                  inputRange: [0, 0.2, 1],
                  outputRange: [0, 1, 1],
                }),
                transform: [
                  { scale: leaf },
                  {
                    rotate: leaf.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['-35deg', '0deg'],
                    }),
                  },
                ],
              },
            ]}
          />
        </View>

        <Animated.View
          style={{
            marginTop: WORD_GAP,
            opacity: word,
            transform: [
              {
                translateY: word.interpolate({
                  inputRange: [0, 1],
                  outputRange: [14, 0],
                }),
              },
            ],
          }}
        >
          <Svg width={320} height={WORD_H}>
            <Defs>
              <LinearGradient
                id="word"
                x1="45"
                y1="0"
                x2="215"
                y2="0"
                gradientUnits="userSpaceOnUse"
              >
                <Stop offset="0" stopColor={PURPLE} />
                <Stop offset="1" stopColor={BLUE} />
              </LinearGradient>
            </Defs>
            <SvgText
              x={160}
              y={38}
              textAnchor="middle"
              fontFamily={fonts.bold}
              fontWeight="bold"
              fontSize={36}
              letterSpacing={0.5}
              fill="url(#word)"
            >
              MyDietitian
            </SvgText>
          </Svg>
        </Animated.View>

        <Animated.Text
          style={[
            styles.tagline,
            {
              opacity: tag,
              transform: [
                {
                  translateY: tag.interpolate({
                    inputRange: [0, 1],
                    outputRange: [8, 0],
                  }),
                },
              ],
            },
          ]}
        >
          VERIFIED DIETITIANS, MADE SIMPLE
        </Animated.Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  centre: { position: 'absolute', left: 0, alignItems: 'center' },
  leaf: { position: 'absolute', transformOrigin: '5% 90%' },
  pulse: { position: 'absolute', borderWidth: 3, borderColor: BLUE },
  tagline: {
    marginTop: 6,
    height: TAG_H,
    fontFamily: fonts.semiBold,
    fontSize: 11,
    letterSpacing: 2.2,
    color: GREY,
  },
});

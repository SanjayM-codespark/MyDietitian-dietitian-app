import React, { useCallback, useEffect, useRef } from 'react';
import {
  FlatList,
  Image,
  ImageSourcePropType,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import PrimaryButton from '../components/PrimaryButton';
import { ScreenProps } from '../navigation/types';
import { colors, fonts, spacing } from '../theme';

type Slide = { label: string; image: ImageSourcePropType };

// TODO: 3x exports from the Figma (these are cut from a 1x screenshot)
const SLIDES: Slide[] = [
  { label: 'Diet Plans', image: require('../assets/images/onboarding/diet_plans.png') },
  { label: 'Appointments', image: require('../assets/images/onboarding/appointments.png') },
  { label: 'Earnings', image: require('../assets/images/onboarding/earnings.png') },
  { label: 'Welcome to Your Practice', image: require('../assets/images/onboarding/practice.png') },
];

const IMG_RATIO = 322 / 280;
const GAP = 16;
const REPEAT = 200; // "endless" loop: the slides repeated, starting in the middle
const AUTO_MS = 2400;

export default function OnboardingScreen({ navigation }: ScreenProps<'Onboarding'>) {
  const { width } = useWindowDimensions();
  const card = Math.round(width * 0.6);
  const step = card + GAP;
  const side = (width - card) / 2; // centres the active card

  const list = useRef<FlatList<number>>(null);
  const index = useRef((REPEAT / 2) * SLIDES.length);
  const dragging = useRef(false);

  const data = useRef(Array.from({ length: REPEAT * SLIDES.length }, (_, i) => i)).current;

  // auto-advance, paused while the user is swiping
  useEffect(() => {
    const id = setInterval(() => {
      if (dragging.current) {
        return;
      }
      index.current += 1;
      list.current?.scrollToOffset({ offset: index.current * step, animated: true });
    }, AUTO_MS);
    return () => clearInterval(id);
  }, [step]);

  const onSettle = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      index.current = Math.round(e.nativeEvent.contentOffset.x / step);
      dragging.current = false;
    },
    [step],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />
      {/* mint → lime wash behind the carousel, fading into the page */}
      <Svg width={width} height={560} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id="wash" x1="0" y1="0" x2="0.6" y2="1">
            <Stop offset="0" stopColor="#CBEFE2" />
            <Stop offset="0.45" stopColor="#EAF8D6" />
            <Stop offset="1" stopColor={colors.background} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={560} fill="url(#wash)" />
      </Svg>

      <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
        <View style={styles.carousel}>
          <FlatList
            ref={list}
            data={data}
            horizontal
            style={styles.list}
            keyExtractor={i => String(i)}
            showsHorizontalScrollIndicator={false}
            snapToInterval={step}
            decelerationRate="fast"
            contentContainerStyle={{ paddingHorizontal: side }}
            initialScrollIndex={index.current}
            getItemLayout={(_, i) => ({ length: step, offset: step * i, index: i })}
            initialNumToRender={5}
            windowSize={5}
            onScrollBeginDrag={() => (dragging.current = true)}
            onMomentumScrollEnd={onSettle}
            renderItem={({ item }) => {
              const s = SLIDES[item % SLIDES.length];
              return (
                <View style={[styles.card, { width: card, height: card * IMG_RATIO, marginRight: GAP }]}>
                  <Image source={s.image} style={{ width: card, height: card * IMG_RATIO }} resizeMode="cover" />
                  <View style={styles.label}>
                    <Text style={styles.labelText} numberOfLines={1}>
                      {s.label}
                    </Text>
                  </View>
                </View>
              );
            }}
          />
        </View>

        <View style={styles.bottom}>
          <Text style={styles.title}>Manage Your</Text>
          <View style={styles.highlightRow}>
            {/* soft lime marker behind the middle line */}
            <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
              <Defs>
                <LinearGradient id="marker" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor={colors.lime} stopOpacity={0} />
                  <Stop offset="0.2" stopColor={colors.lime} stopOpacity={0.55} />
                  <Stop offset="0.8" stopColor={colors.lime} stopOpacity={0.55} />
                  <Stop offset="1" stopColor={colors.lime} stopOpacity={0} />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#marker)" />
            </Svg>
            <Text style={styles.title}>Nutrition Practice</Text>
          </View>
          <Text style={styles.title}>with Ease.</Text>
          <Text style={styles.subtitle}>
            Handle bookings, patients, diet plans,{'\n'}consultations, and earnings — all in one place.
          </Text>

          <PrimaryButton
            title="Get Started"
            variant="lime"
            withArrow
            onPress={() => navigation.navigate('CreateAccount')}
            style={styles.cta}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  carousel: { flex: 1, justifyContent: 'center' },
  list: { flexGrow: 0 },
  card: { borderRadius: 24, overflow: 'hidden' },
  label: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 14,
    height: 50,
    borderRadius: 14,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    shadowColor: '#0B1F14',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  labelText: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  bottom: { paddingHorizontal: spacing.screen, paddingBottom: 12, alignItems: 'center' },
  highlightRow: { paddingHorizontal: 14 },
  title: {
    fontFamily: fonts.headingHeavy,
    fontSize: 30,
    lineHeight: 40,
    textAlign: 'center',
    color: colors.primary,
    letterSpacing: -0.3,
  },
  subtitle: {
    marginTop: 12,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    color: colors.textBody,
  },
  cta: { alignSelf: 'stretch', marginTop: 26 },
});

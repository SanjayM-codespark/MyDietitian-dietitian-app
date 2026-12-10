import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../theme';
import Icon, { IconName } from './Icon';

const ICONS: Record<string, { icon: IconName; active: IconName; label: string }> = {
  Home: { icon: 'home', active: 'homeFilled', label: 'Home' },
  Appointments: { icon: 'calendarTab', active: 'calendarTab', label: 'Appointments' },
  Earnings: { icon: 'coins', active: 'coins', label: 'Earnings' },
  Profile: { icon: 'user', active: 'user', label: 'Profile' },
};

export const TAB_BAR_SPACE = 100; // bottom padding screens need so content clears the bar

const BAR_H = 60;
const BAR_PAD = 10;
const ITEM_H = 38;
const ICON = 20;
const COLLAPSED_W = 40;
const PILL_PAD = 15;
const LABEL_GAP = 6;
const LABEL_X = PILL_PAD + ICON + LABEL_GAP;

const SPRING = { friction: 9, tension: 85, useNativeDriver: false } as const;

/**
 * Floating pill tab bar.
 * Switching tabs slides the dark pill to the new tab with a spring while the
 * old tab collapses to an icon and the new one expands to reveal its label;
 * the icon cross-fades dark → white and pops as the pill arrives.
 *
 * Everything runs on one JS-driven Animated graph, so it looks identical on
 * Android and iOS (no LayoutAnimation / native-driver mixing).
 */
export default function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const n = state.routes.length;
  const [innerW, setInnerW] = useState(0);
  const [labelW, setLabelW] = useState<Record<string, number>>({});

  const anim = useRef({
    pillX: new Animated.Value(0),
    pillW: new Animated.Value(0),
    x: state.routes.map(() => new Animated.Value(0)),
    w: state.routes.map(() => new Animated.Value(COLLAPSED_W)),
    on: state.routes.map((_, i) => new Animated.Value(i === state.index ? 1 : 0)),
    pop: state.routes.map(() => new Animated.Value(1)),
  }).current;
  const placed = useRef(false);

  const ready = innerW > 0 && state.routes.every(r => labelW[r.name] != null);

  useEffect(() => {
    if (!ready) {
      return;
    }
    // target layout for the focused tab
    const widths = state.routes.map((r, i) =>
      i === state.index ? LABEL_X + labelW[r.name] + PILL_PAD : COLLAPSED_W,
    );
    const gap = (innerW - widths.reduce((a, b) => a + b, 0)) / (n - 1);
    const xs = widths.map((_, i) => widths.slice(0, i).reduce((a, b) => a + b, 0) + gap * i);

    if (!placed.current) {
      // first layout: snap into place, no animation
      placed.current = true;
      anim.pillX.setValue(xs[state.index]);
      anim.pillW.setValue(widths[state.index]);
      xs.forEach((x, i) => anim.x[i].setValue(x));
      widths.forEach((w, i) => anim.w[i].setValue(w));
      return;
    }

    anim.pop[state.index].setValue(0.65);
    Animated.parallel([
      Animated.spring(anim.pillX, { toValue: xs[state.index], ...SPRING }),
      Animated.spring(anim.pillW, { toValue: widths[state.index], ...SPRING }),
      ...xs.map((x, i) => Animated.spring(anim.x[i], { toValue: x, ...SPRING })),
      ...widths.map((w, i) => Animated.spring(anim.w[i], { toValue: w, ...SPRING })),
      ...anim.on.map((v, i) =>
        Animated.timing(v, {
          toValue: i === state.index ? 1 : 0,
          duration: i === state.index ? 260 : 160,
          delay: i === state.index ? 80 : 0,
          useNativeDriver: false,
        }),
      ),
      Animated.spring(anim.pop[state.index], {
        toValue: 1,
        friction: 4,
        tension: 160,
        useNativeDriver: false,
      }),
    ]).start();
  }, [ready, state.index, innerW, labelW, state.routes, n, anim]);

  return (
    <View style={[styles.wrap, { bottom: Math.max(insets.bottom - 8, 12) }]}>
      {/* invisible labels — measured once so the pill knows how wide to grow */}
      <View style={styles.measure} pointerEvents="none">
        {state.routes.map(r => (
          <Text
            key={r.key}
            style={styles.label}
            onLayout={e => {
              const w = Math.ceil(e.nativeEvent.layout.width);
              setLabelW(prev => (prev[r.name] === w ? prev : { ...prev, [r.name]: w }));
            }}
          >
            {ICONS[r.name].label}
          </Text>
        ))}
      </View>

      <View style={styles.bar}>
        <View style={styles.track} onLayout={e => setInnerW(e.nativeEvent.layout.width)}>
          {ready && (
            <>
              <Animated.View style={[styles.pill, { left: anim.pillX, width: anim.pillW }]} />

              {state.routes.map((route, index) => {
                const focused = state.index === index;
                const cfg = ICONS[route.name];
                const on = anim.on[index];
                const onPress = () => {
                  const event = navigation.emit({
                    type: 'tabPress',
                    target: route.key,
                    canPreventDefault: true,
                  });
                  if (!focused && !event.defaultPrevented) {
                    navigation.navigate(route.name);
                  }
                };

                return (
                  <Animated.View
                    key={route.key}
                    style={[styles.item, { left: anim.x[index], width: anim.w[index] }]}
                  >
                    <Pressable
                      onPress={onPress}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: focused }}
                      accessibilityLabel={cfg.label}
                      hitSlop={6}
                      style={styles.hit}
                    >
                      <Animated.View
                        style={[
                          styles.icon,
                          {
                            left: on.interpolate({
                              inputRange: [0, 1],
                              outputRange: [(COLLAPSED_W - ICON) / 2, PILL_PAD],
                            }),
                            transform: [{ scale: anim.pop[index] }],
                          },
                        ]}
                      >
                        {/* dark (idle) and white (focused) icons cross-fade */}
                        <Animated.View
                          style={[
                            styles.layer,
                            { opacity: on.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) },
                          ]}
                        >
                          <Icon name={cfg.icon} size={ICON} strokeWidth={1.8} color={colors.text} />
                        </Animated.View>
                        <Animated.View style={[styles.layer, { opacity: on }]}>
                          <Icon name={cfg.active} size={ICON} strokeWidth={1.8} color={colors.white} />
                        </Animated.View>
                      </Animated.View>

                      <Animated.Text
                        numberOfLines={1}
                        style={[
                          styles.label,
                          styles.labelOn,
                          {
                            opacity: on,
                            transform: [
                              { translateX: on.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) },
                            ],
                          },
                        ]}
                      >
                        {cfg.label}
                      </Animated.Text>
                    </Pressable>
                  </Animated.View>
                );
              })}
            </>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 17, right: 17 },
  measure: { position: 'absolute', opacity: 0, flexDirection: 'row' },
  bar: {
    height: BAR_H,
    borderRadius: BAR_H / 2,
    backgroundColor: colors.surface,
    paddingHorizontal: BAR_PAD,
    justifyContent: 'center',
    shadowColor: '#0B1F14',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  track: { height: ITEM_H },
  pill: {
    position: 'absolute',
    top: 0,
    height: ITEM_H,
    borderRadius: ITEM_H / 2,
    backgroundColor: colors.primary,
  },
  item: {
    position: 'absolute',
    top: 0,
    height: ITEM_H,
    overflow: 'hidden',
    borderRadius: ITEM_H / 2,
  },
  hit: { flex: 1 },
  icon: {
    position: 'absolute',
    top: (ITEM_H - ICON) / 2,
    width: ICON,
    height: ICON,
  },
  layer: { position: 'absolute', top: 0, left: 0 },
  label: { fontFamily: fonts.bold, fontSize: 12.5 },
  labelOn: {
    position: 'absolute',
    left: LABEL_X,
    top: (ITEM_H - 17) / 2,
    color: colors.white,
  },
});

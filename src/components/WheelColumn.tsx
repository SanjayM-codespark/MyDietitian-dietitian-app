import React, { useEffect, useRef } from 'react';
import {
  Animated,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  View,
} from 'react-native';
import { colors, fonts } from '../theme';

export const ITEM_HEIGHT = 44;
export const VISIBLE_ITEMS = 5;
const PAD = ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2);

type Props = {
  data: string[];
  index: number;
  onChange: (index: number) => void;
  flex?: number;
};

/** A single snapping wheel, iOS-picker style, that looks the same on both platforms. */
export default function WheelColumn({ data, index, onChange, flex = 1 }: Props) {
  const ref = useRef<any>(null);
  const scrollY = useRef(new Animated.Value(index * ITEM_HEIGHT)).current;
  const lastIndex = useRef(index);

  // Keep the wheel in sync when the index is changed from outside
  // (e.g. day clamped from 31 → 29 when switching to February).
  useEffect(() => {
    if (index !== lastIndex.current) {
      lastIndex.current = index;
      ref.current?.scrollTo({ y: index * ITEM_HEIGHT, animated: true });
    }
  }, [index]);

  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.max(
      0,
      Math.min(data.length - 1, Math.round(e.nativeEvent.contentOffset.y / ITEM_HEIGHT)),
    );
    if (i !== lastIndex.current) {
      lastIndex.current = i;
      onChange(i);
    }
  };

  return (
    <View style={{ flex, height: ITEM_HEIGHT * VISIBLE_ITEMS }}>
      <Animated.ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        nestedScrollEnabled
        contentContainerStyle={{ paddingVertical: PAD }}
        onLayout={() =>
          ref.current?.scrollTo({ y: index * ITEM_HEIGHT, animated: false })
        }
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true },
        )}
        scrollEventThrottle={16}
        onMomentumScrollEnd={settle}
        onScrollEndDrag={e => {
          // No momentum (slow drag): settle immediately.
          if (!e.nativeEvent.velocity || Math.abs(e.nativeEvent.velocity.y) < 0.05) {
            settle(e);
          }
        }}
      >
        {data.map((label, i) => {
          const inputRange = [
            (i - 2) * ITEM_HEIGHT,
            (i - 1) * ITEM_HEIGHT,
            i * ITEM_HEIGHT,
            (i + 1) * ITEM_HEIGHT,
            (i + 2) * ITEM_HEIGHT,
          ];
          const opacity = scrollY.interpolate({
            inputRange,
            outputRange: [0.25, 0.5, 1, 0.5, 0.25],
            extrapolate: 'clamp',
          });
          const scale = scrollY.interpolate({
            inputRange,
            outputRange: [0.86, 0.93, 1, 0.93, 0.86],
            extrapolate: 'clamp',
          });
          return (
            <Animated.Text
              key={label}
              style={[styles.item, { opacity, transform: [{ scale }] }]}
              onPress={() =>
                ref.current?.scrollTo({ y: i * ITEM_HEIGHT, animated: true })
              }
            >
              {label}
            </Animated.Text>
          );
        })}
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    height: ITEM_HEIGHT,
    lineHeight: ITEM_HEIGHT,
    textAlign: 'center',
    fontFamily: fonts.semiBold,
    fontSize: 17,
    color: colors.text,
  },
});

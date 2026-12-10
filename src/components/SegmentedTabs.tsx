import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';

type Props<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

const PAD = 5;

/** Upcoming / Completed / Cancelled switcher — the dark pill slides between options. */
export default function SegmentedTabs<T extends string>({ options, value, onChange }: Props<T>) {
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex(o => o.value === value));
  const x = useRef(new Animated.Value(index)).current;
  const segW = width > 0 ? (width - PAD * 2) / options.length : 0;

  useEffect(() => {
    Animated.spring(x, {
      toValue: index,
      friction: 9,
      tension: 90,
      useNativeDriver: true,
    }).start();
  }, [index, x]);

  return (
    <View
      style={styles.wrap}
      onLayout={e => setWidth(e.nativeEvent.layout.width)}
      accessibilityRole="tablist"
    >
      {segW > 0 && (
        <Animated.View
          style={[
            styles.pill,
            {
              width: segW,
              transform: [
                {
                  translateX: x.interpolate({
                    inputRange: [0, options.length - 1],
                    outputRange: [0, segW * (options.length - 1)],
                  }),
                },
              ],
            },
          ]}
        />
      )}
      {options.map(o => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            style={styles.segment}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
          >
            <Text style={[styles.label, selected && styles.labelOn]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    height: 56,
    flexDirection: 'row',
    padding: PAD,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pill: {
    position: 'absolute',
    top: PAD - 1,
    left: PAD - 1,
    bottom: PAD - 1,
    borderRadius: 11,
    backgroundColor: colors.primary,
  },
  segment: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.semiBold, fontSize: 14.5, color: colors.text },
  labelOn: { color: colors.white },
});

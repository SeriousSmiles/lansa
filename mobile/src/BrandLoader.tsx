import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import { useMotion } from './session';

// Match .lx-loader in the LANSA stylesheet, including the easing of each
// take-off and landing. Sample once so each phone animates on its native driver.
const beats = [0, 0.1, 0.42, 0.72, 0.8, 0.92, 1];
const curves = [
  Easing.bezier(0.3, 0, 0.4, 1),
  Easing.bezier(0.15, 0.7, 0.3, 1),
  Easing.bezier(0.7, 0, 0.85, 0.3),
  Easing.bezier(0.2, 0.8, 0.3, 1),
  Easing.bezier(0.3, 1.6, 0.5, 1),
  Easing.linear,
];
const times = Array.from({ length: 101 }, (_, i) => i / 100);
function hop(values: number[]) {
  return times.map((t) => {
    const end = beats.findIndex((b) => b > t);
    if (end < 0) return values[values.length - 1];
    const start = end - 1;
    const weight = curves[start]((t - beats[start]) / (beats[end] - beats[start]));
    return values[start] + (values[end] - values[start]) * weight;
  });
}
const heights = hop([0, -2, -30, -2, 0, 0, 0]),
  angles = hop([0, 0, 100, 180, 180, 180, 180]).map((v) => v + 'deg');
const widths = hop([1.3, 0.8, 1.04, 0.8, 1.36, 1.3, 1.3]),
  scales = hop([0.62, 1.3, 0.96, 1.3, 0.56, 0.62, 0.62]);
const shadowTimes = [0, 0.42, 0.8, 0.92, 1],
  colors = ['#F26477', '#2B7CEE', '#FF9F1A', '#1FB7AD'];
function Piece({ index, motion }: { index: number; motion: boolean }) {
  const clock = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(clock, {
        toValue: 1,
        duration: motion ? 1150 : 1600,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
        isInteraction: false,
      }),
    );
    const delay = setTimeout(() => animation.start(), index * 140);
    return () => {
      clearTimeout(delay);
      animation.stop();
      clock.setValue(0);
    };
  }, [motion, clock, index]);
  const interp = (inputRange: number[], outputRange: number[]) =>
    clock.interpolate({ inputRange, outputRange });
  return (
    <View style={{ width: 11, height: 11 }}>
      <Animated.View
        style={{
          position: 'absolute',
          left: -1,
          right: -1,
          bottom: -5,
          height: 3,
          borderRadius: 8,
          backgroundColor: 'rgba(2,8,23,.14)',
          opacity: motion ? interp(shadowTimes, [1, 0.35, 1, 1, 1]) : 1,
          transform: motion ? [{ scaleX: interp(shadowTimes, [1.25, 0.5, 1.35, 1.25, 1.25]) }] : [],
        }}
      />
      <Animated.View
        style={{
          width: 11,
          height: 11,
          borderRadius: index % 2 ? 5.5 : 2.64,
          backgroundColor: colors[index],
          transformOrigin: '50% 100%',
          opacity: motion ? 1 : interp([0, 0.25, 0.5, 0.75, 1], [1, 0.675, 0.35, 0.675, 1]),
          transform: motion
            ? [
                { translateY: interp(times, heights) },
                {
                  rotate:
                    index % 2
                      ? '0deg'
                      : clock.interpolate({ inputRange: times, outputRange: angles }),
                },
                { scaleX: interp(times, widths) },
                { scaleY: interp(times, scales) },
              ]
            : [],
        }}
      />
    </View>
  );
}
export function BrandLoader() {
  const motion = useMotion();
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      style={{
        height: 64,
        width: 64,
        flexDirection: 'row',
        gap: 5,
        alignItems: 'flex-end',
        justifyContent: 'center',
        paddingBottom: 12,
        alignSelf: 'center',
      }}
    >
      {colors.map((color, index) => (
        <Piece key={color} index={index} motion={motion} />
      ))}
    </View>
  );
}

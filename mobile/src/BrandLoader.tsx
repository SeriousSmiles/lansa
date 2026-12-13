import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import { useMotion } from './session';

const beats = [0, 0.1, 0.42, 0.72, 0.8, 0.92, 1],
  colors = ['#F2667A', '#3884ED', '#FF9F1C', '#1FB5AC'];
function Piece({ index, motion }: { index: number; motion: boolean }) {
  const clock = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!motion) return;
    const loop = Animated.loop(
      Animated.timing(clock, {
        toValue: 1,
        duration: 1150,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
        isInteraction: false,
      }),
    );
    const timer = setTimeout(() => loop.start(), index * 140);
    return () => {
      clearTimeout(timer);
      loop.stop();
      clock.setValue(0);
    };
  }, [motion, clock, index]);
  const frame = (out: number[]) => clock.interpolate({ inputRange: beats, outputRange: out });
  return (
    <View style={{ width: 11, height: 11 }}>
      <Animated.View
        style={{
          position: 'absolute',
          left: -1,
          right: -1,
          height: 3,
          bottom: -5,
          borderRadius: 9,
          backgroundColor: '#171B38',
          opacity: motion ? frame([0.14, 0.13, 0.04, 0.13, 0.14, 0.14, 0.14]) : 0.14,
        }}
      />
      <Animated.View
        style={{
          width: 11,
          height: 11,
          borderRadius: index % 2 ? 6 : 2.5,
          backgroundColor: colors[index],
          transform: motion
            ? [
                { translateY: frame([0, -2, -30, -2, 0, 0, 0]) },
                {
                  rotate:
                    index % 2
                      ? '0deg'
                      : clock.interpolate({
                          inputRange: beats,
                          outputRange: [
                            '0deg',
                            '0deg',
                            '90deg',
                            '174deg',
                            '180deg',
                            '180deg',
                            '180deg',
                          ],
                        }),
                },
                { scaleX: frame([1.3, 0.8, 1.04, 0.8, 1.36, 1.3, 1.3]) },
                { scaleY: frame([0.62, 1.3, 0.96, 1.3, 0.56, 0.62, 0.62]) },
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
      {colors.map((_, index) => (
        <Piece key={index} index={index} motion={motion} />
      ))}
    </View>
  );
}

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon } from './Icon';
import { Button, C, fonts, Notice, Photo, s, Tag } from './ui';
import { type Art, type Direction } from './model';
import { reason, tap, useMotion } from './session';

interface Props {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  location: string;
  skills: string[];
  image?: string | null;
  art?: Art;
  employer?: boolean;
  onDetails: () => void;
  onDecision: (direction: Direction) => Promise<() => void>;
}
export function Deck(props: Props) {
  const width = Math.min(useWindowDimensions().width - 36, 520);
  const x = useSharedValue(0),
    lock = useRef(false),
    mounted = useRef(true);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const motion = useMotion();
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const pending = useRef<(() => void) | null>(null);
  const finish = useCallback(() => {
    if (!mounted.current) return;
    pending.current?.();
    pending.current = null;
    lock.current = false;
    setBusy(false);
  }, []);
  const act = async (direction: Direction) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const done = await props.onDecision(direction);
      if (!mounted.current) return;
      pending.current = done;
      tap(direction === 'right');
      x.value = withTiming(
        motion ? (direction === 'right' ? width : -width) : 0,
        { duration: motion ? 170 : 0 },
        (finished) => {
          if (finished) scheduleOnRN(finish);
        },
      );
    } catch (e) {
      if (mounted.current) {
        x.value = withSpring(0);
        lock.current = false;
        setBusy(false);
        setError(reason(e));
      }
    }
  };
  const actionRef = useRef(act);
  actionRef.current = act;
  const release = useCallback((dir: Direction) => {
    void actionRef.current(dir);
  }, []);
  const pan = Gesture.Pan()
    .enabled(!busy)
    .activeOffsetX([-14, 14])
    .failOffsetY([-24, 24])
    .onUpdate((ev) => {
      x.value = ev.translationX * 0.76;
    })
    .onEnd((ev) => {
      if (Math.abs(ev.translationX) > Math.min(width * 0.24, 95) || Math.abs(ev.velocityX) > 750) {
        scheduleOnRN(
          release,
          (Math.abs(ev.translationX) > 18 ? ev.translationX : ev.velocityX) > 0 ? 'right' : 'left',
        );
      } else {
        x.value = withSpring(0);
      }
    })
    .onFinalize((_e, ok) => {
      if (!ok) x.value = withSpring(0);
    });
  const anim = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { rotate: (motion ? Math.max(-8, Math.min(8, x.value / 25)) : 0) + 'deg' },
    ],
  }));
  return (
    <View style={{ gap: 11 }}>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.card, anim]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={'View ' + props.title}
            onPress={props.onDetails}
            disabled={busy}
          >
            <View style={{ height: 176, backgroundColor: C.sky }}>
              <Photo
                remote={props.image}
                local={props.art}
                style={{ width: '100%', height: '100%' }}
              />
              <View style={styles.flag}>
                <Text style={styles.flagText}>{props.category}</Text>
              </View>
            </View>
            <View style={{ padding: 17, gap: 7 }}>
              <Text style={s.over}>{props.subtitle}</Text>
              <Text style={[s.title, { fontSize: 28, lineHeight: 32 }]}>{props.title}</Text>
              {props.location ? (
                <View style={s.inline}>
                  <Icon name="discover" size={16} />
                  <Text style={s.caption}>{props.location}</Text>
                </View>
              ) : null}
              {props.skills.length ? (
                <View style={[s.tags, { marginTop: 3 }]}>
                  {props.skills.slice(0, 3).map((v) => (
                    <Tag key={v} label={v} color={C.soft} />
                  ))}
                </View>
              ) : null}
            </View>
          </Pressable>
        </Animated.View>
      </GestureDetector>
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button
            label="Pass"
            tone="light"
            icon="close"
            disabled={busy}
            onPress={() => void act('left')}
          />
        </View>
        <View style={{ flex: 1.7 }}>
          <Button
            label={props.employer ? 'Show interest' : 'Save opportunity'}
            icon={props.employer ? 'match' : 'saved'}
            disabled={busy}
            onPress={() => void act('right')}
          />
        </View>
      </View>
      <Button
        label={props.employer ? 'View profile' : 'View opportunity'}
        tone="plain"
        small
        disabled={busy}
        onPress={props.onDetails}
      />
      <Notice error text={error} />
    </View>
  );
}
const styles = StyleSheet.create({
  card: {
    backgroundColor: C.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.line,
    overflow: 'hidden',
  },
  flag: {
    position: 'absolute',
    left: 13,
    top: 13,
    borderRadius: 99,
    paddingHorizontal: 11,
    paddingVertical: 6,
    backgroundColor: C.white,
  },
  flagText: { color: C.ink, fontFamily: fonts.strong, fontSize: 12, textTransform: 'capitalize' },
  actions: { flexDirection: 'row', gap: 9 },
  action: { flex: 1 },
});

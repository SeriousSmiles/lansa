import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, fonts, logo } from '../ui';
import { Icon } from '../Icon';
import { tap, useMotion } from '../session';
import { presentationOnly } from '../presentation';

export const evening = require('../../assets/event-evening.jpg');
const ticket = require('../../assets/intro-pass.json'),
  people = require('../../assets/intro-meet.json');
const workPhoto = require('../../surfaces/media/journey-seeker-cv.jpg');
const hirePhoto = require('../../assets/team.jpg');
const palettes = [
  {
    ground: '#151B50',
    ink: '#FFF9EF',
    accent: '#FFBE62',
    action: '#FFBE62',
    onAction: '#161B4D',
    border: '#FFFFFF6B',
    dot: '#8E8FAB',
  },
  {
    ground: '#FFB8A4',
    ink: '#242044',
    accent: '#77324B',
    action: '#252045',
    onAction: '#FFF6EF',
    border: '#24204438',
    dot: '#BE8F87',
  },
  {
    ground: '#9DE1CD',
    ink: '#103D41',
    accent: '#236453',
    action: '#123F43',
    onAction: '#F5FFF8',
    border: '#103D4138',
    dot: '#67A99A',
  },
];
const slides = [
  {
    a: 'Your pass.',
    b: 'Your night.',
    copy: 'RSVP in a few taps. Keep your entry QR ready for the door.',
  },
  {
    a: 'Meet once.',
    b: 'Stay in touch.',
    copy: 'Scan a connection card to save a name, a face and a way to follow up.',
  },
  {
    a: 'Beyond',
    b: 'the event.',
    copy: 'Build a profile to find work, or introduce your company to the people you want to hire.',
  },
];

// The 48 frames come from the LANSA wordmark film. The alpha atlas lets the
// existing animation play over a photograph with no white video rectangle.
const frameTimes: number[] = [],
  frameX: number[] = [],
  frameY: number[] = [];
for (let i = 0; i < 48; i++) {
  const start = i / 48,
    end = i === 47 ? 1 : (i + 1) / 48 - 0.0001;
  frameTimes.push(start, end);
  frameX.push(-(i % 12) * 103, -(i % 12) * 103);
  frameY.push(-Math.floor(i / 12) * 60, -Math.floor(i / 12) * 60);
}
function Wordmark({ motion, ink }: { motion: boolean; ink: string }) {
  const time = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!motion) return;
    const play = Animated.timing(time, {
      toValue: 1,
      duration: 3917,
      easing: Easing.linear,
      useNativeDriver: Platform.OS !== 'web',
      isInteraction: false,
    });
    play.start();
    return () => play.stop();
  }, [motion, time]);
  if (!motion)
    return (
      <Image
        source={logo}
        resizeMode="contain"
        accessibilityLabel="LANSA"
        style={{ width: 94, height: 34, tintColor: ink }}
      />
    );
  return (
    <View
      accessible
      accessibilityLabel="LANSA"
      style={{ width: 103, height: 56, overflow: 'hidden', justifyContent: 'center' }}
    >
      <Animated.Image
        source={require('../../assets/wordmark-motion.png')}
        resizeMode="stretch"
        fadeDuration={0}
        style={{
          position: 'absolute',
          left: 0,
          top: -2,
          width: 1236,
          height: 240,
          tintColor: ink,
          transform: [
            { translateX: time.interpolate({ inputRange: frameTimes, outputRange: frameX }) },
            { translateY: time.interpolate({ inputRange: frameTimes, outputRange: frameY }) },
          ],
        }}
      />
    </View>
  );
}

function PhotoCard({
  photo,
  label,
  width,
  rotate,
  right,
  top,
}: {
  photo: number;
  label: string;
  width: number;
  rotate: string;
  right: number;
  top: number;
}) {
  return (
    <View
      style={{
        position: 'absolute',
        width,
        right,
        top,
        transform: [{ rotate }],
        backgroundColor: '#FFFCF4',
        padding: 5,
        borderRadius: 15,
        shadowColor: '#123B3C',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.18,
        shadowRadius: 9,
        elevation: 4,
      }}
    >
      <Image
        source={photo}
        resizeMode="cover"
        style={{ width: '100%', height: width * 0.73, borderRadius: 11 }}
      />
      <Text
        allowFontScaling={false}
        style={{
          fontFamily: fonts.head,
          color: '#163F42',
          fontSize: Math.max(11, width * 0.083),
          paddingHorizontal: 5,
          paddingVertical: 5,
        }}
      >
        {label}
      </Text>
    </View>
  );
}
function Orbit({
  size,
  left,
  top,
  color,
}: {
  size: number;
  left: number;
  top: number;
  color: string;
}) {
  return (
    <View
      style={{
        position: 'absolute',
        left,
        top,
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1.3,
        borderColor: color,
      }}
    />
  );
}
function Artwork({
  i,
  width,
  height,
  offset,
  motion,
}: {
  i: number;
  width: number;
  height: number;
  offset: Animated.Value;
  motion: boolean;
}) {
  const range = [(i - 1) * width, i * width, (i + 1) * width];
  const shift = offset.interpolate({
    inputRange: range,
    outputRange: [-width * 0.15, 0, width * 0.15],
    extrapolate: 'clamp',
  });
  const tilt = offset.interpolate({
    inputRange: range,
    outputRange: ['-8deg', '0deg', '8deg'],
    extrapolate: 'clamp',
  });
  const size = Math.min(width * 0.86, height * 0.93, 402);
  const card = Math.min(width * 0.48, height * 0.62, 226);
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={{ height, width, justifyContent: 'center', alignItems: 'center' }}
    >
      {i === 1 && (
        <>
          <Orbit size={width * 1.12} left={width * 0.02} top={height * 0.13} color="#D389813B" />
          <Orbit size={width * 0.84} left={width * 0.16} top={height * 0.28} color="#D389814A" />
        </>
      )}
      {i === 2 && (
        <>
          <Orbit size={width * 1.49} left={-width * 0.19} top={height * 0.08} color="#2E897F3E" />
          <Orbit size={width * 1.19} left={-width * 0.04} top={height * 0.23} color="#2E897F47" />
        </>
      )}
      <Animated.View
        style={{
          width,
          height,
          alignItems: 'center',
          justifyContent: 'center',
          transform: motion ? [{ translateX: shift }, { rotate: tilt }] : [],
        }}
      >
        {i === 0 ? (
          <Image
            source={ticket}
            resizeMode="contain"
            style={{
              position: 'absolute',
              right: width * 0.028,
              bottom: -height * 0.048,
              width: Math.min(width * 0.47, height * 0.65),
              height: Math.min(width * 0.47, height * 0.65),
              transform: [{ rotate: '8deg' }],
            }}
          />
        ) : i === 1 ? (
          <Image
            source={people}
            resizeMode="contain"
            style={{ height: size, width: size, transform: [{ rotate: '-5deg' }] }}
          />
        ) : (
          <>
            <PhotoCard
              photo={workPhoto}
              label="Find work"
              width={card}
              rotate="-11deg"
              right={width * 0.44}
              top={(height - card * 1.12) / 2}
            />
            <PhotoCard
              photo={hirePhoto}
              label="Hire talent"
              width={card}
              rotate="9deg"
              right={width * 0.1}
              top={(height - card * 0.66) / 2}
            />
          </>
        )}
      </Animated.View>
    </View>
  );
}

export function Intro({
  startDemo,
  signIn,
  invite,
}: {
  startDemo: () => void;
  signIn: () => void;
  invite: () => void;
}) {
  const window = useWindowDimensions(),
    ins = useSafeAreaInsets(),
    motion = useMotion();
  const [width, setWidth] = useState(Math.min(window.width, 520)),
    [height, setHeight] = useState(window.height),
    [at, setAt] = useState(0);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null),
    offset = useRef(new Animated.Value(0)).current,
    page = useRef(0);
  const program = useRef<number | null>(null);
  const scrollTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const choose = (i: number) => {
    const n = Math.max(0, Math.min(slides.length - 1, i));
    page.current = n;
    setAt(n);
  };
  const move = (i: number) => {
    const next = Math.max(0, Math.min(slides.length - 1, i));
    clearTimeout(scrollTimer.current);
    program.current = next;
    choose(next);
    scroll.current?.scrollTo({ x: width * next, animated: motion });
  };
  useEffect(() => {
    clearTimeout(scrollTimer.current);
    program.current = null;
    scroll.current?.scrollTo({ x: width * page.current, animated: false });
    if (Platform.OS === 'web') offset.setValue(width * page.current);
  }, [width, offset]);
  useEffect(() => () => clearTimeout(scrollTimer.current), []);
  const available = height - ins.top - ins.bottom,
    compact = available < 690,
    side = width < 345 ? 20 : 26;
  const headSize = Math.min(width * 0.151, compact ? 53 : 65);
  const stage = Math.max(
    134,
    Math.min(
      available - (compact ? 342 : 386) - Math.max(0, window.fontScale - 1) * 90,
      width * 1.05,
      468,
    ),
  );
  const native = Platform.OS !== 'web';
  return (
    <View
      style={{ flex: 1, backgroundColor: palettes[at].ground }}
      onLayout={(e) => {
        const l = e.nativeEvent.layout;
        if (l.width > 0) setWidth(l.width);
        if (l.height > 0) setHeight(l.height);
      }}
    >
      <StatusBar barStyle={at === 0 ? 'light-content' : 'dark-content'} />
      <Animated.ScrollView
        ref={scroll}
        horizontal
        pagingEnabled
        directionalLockEnabled
        showsHorizontalScrollIndicator={false}
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="always"
        scrollEventThrottle={16}
        onScrollBeginDrag={() => {
          program.current = null;
        }}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: offset } } }], {
          useNativeDriver: native,
          listener: (event: any) => {
            const pos = event.nativeEvent.contentOffset.x / width;
            if (program.current !== null && Math.abs(pos - program.current) < 0.02)
              program.current = null;
            clearTimeout(scrollTimer.current);
            scrollTimer.current = setTimeout(() => {
              if (program.current === null) choose(Math.round(pos));
            }, 95);
          },
        })}
        onMomentumScrollEnd={(e) => {
          program.current = null;
          choose(Math.round(e.nativeEvent.contentOffset.x / width));
        }}
      >
        {slides.map((slide, i) => {
          const t = palettes[i],
            current = i === at;
          return (
            <ScrollView
              key={slide.a}
              style={{ width, height, backgroundColor: t.ground }}
              showsVerticalScrollIndicator={false}
              accessibilityElementsHidden={!current}
              importantForAccessibility={current ? 'auto' : 'no-hide-descendants'}
              aria-hidden={!current}
              contentContainerStyle={{ minHeight: height }}
            >
              <View
                style={{
                  flexGrow: 1,
                  minHeight: height,
                  overflow: 'hidden',
                  paddingTop: ins.top + 4,
                  paddingBottom: Math.max(ins.bottom, 8),
                }}
              >
                {i === 0 ? (
                  <View
                    pointerEvents="none"
                    style={[
                      StyleSheet.absoluteFill,
                      { bottom: undefined, height: ins.top + stage + 125 },
                    ]}
                  >
                    <Image
                      source={evening}
                      resizeMode="cover"
                      style={{ width: '100%', height: '100%' }}
                    />
                    <LinearGradient
                      colors={[
                        'rgba(21,27,80,.70)',
                        'rgba(21,27,80,.03)',
                        'rgba(21,27,80,.09)',
                        '#151B50',
                      ]}
                      locations={[0, 0.29, 0.56, 1]}
                      style={StyleSheet.absoluteFill}
                    />
                  </View>
                ) : (
                  <LinearGradient
                    colors={
                      i === 1
                        ? ['#FFCEAE', '#FFB8A4', '#FAB6A7']
                        : ['#CBEDD6', '#9DE1CD', '#8FD6C4']
                    }
                    locations={[0, 0.48, 1]}
                    style={StyleSheet.absoluteFill}
                  />
                )}
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    minHeight: 54,
                    paddingHorizontal: side,
                  }}
                >
                  <Wordmark motion={i === 0 && motion} ink={t.ink} />
                  <Pressable
                    accessibilityRole="button"
                    onPress={signIn}
                    style={({ pressed }) => ({
                      minHeight: 44,
                      minWidth: 72,
                      paddingHorizontal: 14,
                      justifyContent: 'center',
                      alignItems: 'center',
                      borderRadius: 24,
                      borderWidth: 1,
                      borderColor: t.border,
                      backgroundColor: i === 0 ? 'rgba(18,25,59,.40)' : 'transparent',
                      opacity: pressed ? 0.75 : 1,
                    })}
                  >
                    <Text style={{ color: t.ink, fontFamily: fonts.strong, fontSize: 14 }}>
                      Log in
                    </Text>
                  </Pressable>
                </View>
                <View style={{ flex: 1, justifyContent: 'center' }}>
                  <Artwork i={i} width={width} height={stage} offset={offset} motion={motion} />
                </View>
                <View
                  style={{
                    paddingHorizontal: side,
                    paddingBottom: compact ? 10 : 17,
                    paddingTop: 6,
                  }}
                >
                  <Text
                    accessibilityRole="header"
                    style={{
                      fontFamily: fonts.title,
                      color: t.ink,
                      fontSize: headSize,
                      lineHeight: headSize * 1.005,
                      letterSpacing: -headSize * 0.052,
                      includeFontPadding: false,
                    }}
                  >
                    {slide.a + '\n'}
                    <Text style={{ color: t.accent }}>{slide.b}</Text>
                  </Text>
                  <Text
                    style={{
                      fontFamily: fonts.body,
                      color: t.ink,
                      fontSize: compact ? 15 : 17,
                      lineHeight: compact ? 21 : 24,
                      maxWidth: 395,
                      marginTop: compact ? 8 : 13,
                    }}
                  >
                    {slide.copy}
                  </Text>
                </View>
                <View style={{ paddingHorizontal: side, paddingTop: 2 }}>
                  <View
                    accessible
                    accessibilityLabel={'Introduction ' + (i + 1) + ' of 3'}
                    style={{
                      height: compact ? 20 : 30,
                      flexDirection: 'row',
                      gap: 6,
                      alignItems: 'center',
                    }}
                  >
                    {slides.map((_, j) => (
                      <View
                        key={j}
                        style={{
                          width: i === j ? 25 : 6,
                          height: 6,
                          borderRadius: 4,
                          backgroundColor: i === j ? t.ink : t.dot,
                        }}
                      />
                    ))}
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      tap();
                      if (i < 2) move(i + 1);
                      else if (presentationOnly) startDemo();
                      else invite();
                    }}
                    style={({ pressed }) => ({
                      minHeight: compact ? 50 : 55,
                      borderRadius: 30,
                      paddingLeft: 23,
                      paddingRight: 8,
                      marginTop: 3,
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      backgroundColor: t.action,
                      opacity: pressed ? 0.85 : 1,
                    })}
                  >
                    <Text style={{ fontFamily: fonts.strong, color: t.onAction, fontSize: 17 }}>
                      {i < 2 ? 'Next' : presentationOnly ? 'Try the event demo' : 'Open my event'}
                    </Text>
                    <View
                      style={{
                        width: 37,
                        height: 37,
                        borderRadius: 20,
                        backgroundColor: i === 0 ? '#FFE2AD' : '#FFFFFF20',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon name="chevron" size={19} color={t.onAction} />
                    </View>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      if (i < 2) move(2);
                      else if (presentationOnly) move(0);
                      else startDemo();
                    }}
                    style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Text style={{ fontFamily: fonts.strong, fontSize: 14, color: t.ink }}>
                      {i < 2
                        ? 'Skip intro'
                        : presentationOnly
                          ? 'Replay intro'
                          : 'Try the event demo'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            </ScrollView>
          );
        })}
      </Animated.ScrollView>
    </View>
  );
}

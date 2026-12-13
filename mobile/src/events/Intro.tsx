import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, fonts, logo } from '../ui';
import { Icon } from '../Icon';
import { tap, useMotion } from '../session';
import { presentationOnly } from '../presentation';
export const evening = require('../../assets/event-evening.jpg');
function WordmarkFilm() {
  const [filmVisible, setFilmVisible] = useState(false);
  const [hasInk, setHasInk] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setHasInk(true), 1500);
    return () => clearTimeout(id);
  }, []);
  const player = useVideoPlayer(require('../../assets/brand-intro.mp4'), (p) => {
    p.muted = true;
    p.loop = false;
    p.play();
  });
  useEffect(() => {
    const ended = player.addListener('playToEnd', () => setFilmVisible(false));
    const status = player.addListener('statusChange', ({ status }) => {
      if (status === 'error') setFilmVisible(false);
    });
    return () => {
      ended.remove();
      status.remove();
    };
  }, [player]);
  return (
    <View
      accessible
      accessibilityLabel="LANSA"
      style={{ width: 105, height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: C.white }}
    >
      <Image
        source={logo}
        resizeMode="contain"
        style={{ width: 84, height: 32, opacity: filmVisible && hasInk ? 0 : 1 }}
      />
      <VideoView
        player={player}
        nativeControls={false}
        contentFit="contain"
        playsInline
        surfaceType="textureView"
        onFirstFrameRender={() => {
          setFilmVisible(true);
          if (Platform.OS === 'web') player.play();
        }}
        allowsPictureInPicture={false}
        style={{
          position: 'absolute',
          width: 94,
          height: 40,
          top: 0,
          opacity: filmVisible && hasInk ? 1 : 0,
        }}
      />
    </View>
  );
}
const slides = [
  {
    title: 'Your night starts here.',
    body: 'Get your event pass. Show it at the door and step into the room.',
    color: '#FFB74D',
    image: require('../../assets/intro-pass.json'),
    alt: 'A layered admission ticket on a coral lanyard',
  },
  {
    title: 'Remember who you met.',
    body: 'Swap contact cards with a scan. Find the people you met again after the event.',
    color: '#69D6BD',
    image: require('../../assets/intro-meet.json'),
    alt: 'Two overlapping enamel contact badges',
  },
  {
    title: 'Take it further.',
    body: 'Build a profile to find work, or open a hiring workspace for your company.',
    color: '#D3C8FF',
    image: require('../../assets/intro-grow.json'),
    alt: 'A blue ribbon climbing three colorful steps',
  },
];
export function Intro({
  startDemo,
  signIn,
  invite,
}: {
  startDemo: () => void;
  signIn: () => void;
  invite: () => void;
}) {
  const dimensions = useWindowDimensions(),
    ins = useSafeAreaInsets(),
    motion = useMotion();
  const [width, setWidth] = useState(Math.min(dimensions.width, 520)),
    [at, setAt] = useState(0);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null),
    offset = useRef(new Animated.Value(0)).current;
  const move = (next: number, animate = motion) => {
    setAt(next);
    scroll.current?.scrollTo({ x: next * width, animated: animate });
  };
  useEffect(() => {
    scroll.current?.scrollTo({ x: at * width, animated: false });
  }, [width]);
  const compact = dimensions.height - ins.top - ins.bottom < 690;
  const intervals = slides.map((_, i) => width * i);
  const ground = offset.interpolate({
    inputRange: intervals,
    outputRange: slides.map((p) => p.color),
    extrapolate: 'clamp',
  });
  return (
    <Animated.View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        flex: 1,
        backgroundColor: ground,
        paddingTop: ins.top,
        paddingBottom: Math.max(ins.bottom, 9),
      }}
    >
      <StatusBar barStyle="dark-content" />
      <View style={{ flexDirection: 'row', gap: 5, paddingHorizontal: 24, paddingTop: 12 }}>
        {slides.map((_, i) => (
          <Pressable
            key={i}
            accessibilityLabel={'Introduction ' + (i + 1)}
            accessibilityRole="button"
            onPress={() => move(i)}
            hitSlop={6}
            style={{
              height: 4,
              flex: 1,
              borderRadius: 3,
              backgroundColor: i <= at ? C.ink : '#191F7128',
            }}
          />
        ))}
      </View>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingHorizontal: 24,
          paddingTop: 12,
        }}
      >
        <View
          style={{
            width: 105,
            height: 40,
            borderRadius: 22,
            overflow: 'hidden',
            backgroundColor: '#FFF',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {motion ? (
            <WordmarkFilm />
          ) : (
            <Image
              source={logo}
              resizeMode="contain"
              accessibilityLabel="LANSA"
              style={{ width: 90, height: 32 }}
            />
          )}
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={signIn}
          style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }}
        >
          <Text style={{ fontFamily: fonts.strong, color: C.ink, fontSize: 16 }}>Log in</Text>
        </Pressable>
      </View>
      <Animated.ScrollView
        ref={scroll}
        horizontal
        pagingEnabled
        style={{ flex: 1 }}
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: offset } } }], {
          useNativeDriver: false,
        })}
        onMomentumScrollEnd={(e) =>
          setAt(Math.max(0, Math.min(2, Math.round(e.nativeEvent.contentOffset.x / width))))
        }
      >
        {slides.map((p, i) => {
          const range = [width * (i - 1), width * i, width * (i + 1)];
          const translateX = offset.interpolate({
            inputRange: range,
            outputRange: [-width * 0.22, 0, width * 0.22],
            extrapolate: 'clamp',
          });
          const rotate = offset.interpolate({
            inputRange: range,
            outputRange: ['-10deg', '0deg', '10deg'],
            extrapolate: 'clamp',
          });
          return (
            <ScrollView
              key={p.title}
              style={{ width }}
              contentContainerStyle={{
                minHeight: '100%',
                alignItems: 'center',
                justifyContent: 'center',
                paddingTop: 9,
                paddingBottom: 9,
                paddingHorizontal: 24,
              }}
            >
              <Animated.Image
                source={p.image}
                accessibilityLabel={p.alt}
                resizeMode="contain"
                style={{
                  width: Math.min(width * 0.88, 392),
                  height: Math.max(
                    135,
                    Math.min(width * 0.9, dimensions.height * (compact ? 0.295 : 0.39)),
                  ),
                  transform: motion ? [{ translateX }, { rotate }] : [],
                }}
              />
              <Text
                accessibilityRole="header"
                style={{
                  fontFamily: fonts.title,
                  color: C.ink,
                  fontSize: compact ? 44 : 54,
                  lineHeight: compact ? 44 : 53,
                  letterSpacing: -2.6,
                  textAlign: 'center',
                  maxWidth: 410,
                  marginTop: compact ? 7 : 14,
                }}
              >
                {p.title}
              </Text>
              <Text
                style={{
                  fontFamily: fonts.body,
                  color: C.ink,
                  fontSize: compact ? 15 : 17,
                  lineHeight: compact ? 21 : 24,
                  textAlign: 'center',
                  maxWidth: 335,
                  marginTop: 11,
                }}
              >
                {p.body}
              </Text>
            </ScrollView>
          );
        })}
      </Animated.ScrollView>
      <View style={{ paddingHorizontal: 24, paddingTop: 6, gap: 5 }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            tap();
            if (at < 2) move(at + 1);
            else if (presentationOnly) startDemo();
            else invite();
          }}
          style={({ pressed }) => ({
            minHeight: 54,
            borderRadius: 28,
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'row',
            gap: 10,
            backgroundColor: C.ink,
            opacity: pressed ? 0.82 : 1,
          })}
        >
          <Text style={{ fontFamily: fonts.strong, fontSize: 17, color: '#FFF' }}>
            {at < 2 ? 'Next' : presentationOnly ? 'Try the event demo' : 'Open my event'}
          </Text>
          <Icon name="chevron" color="#FFF" size={19} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={at < 2 ? () => move(2) : presentationOnly ? () => move(0) : startDemo}
          style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text style={{ fontFamily: fonts.strong, fontSize: 14, color: C.ink }}>
            {at < 2 ? 'Skip intro' : presentationOnly ? 'Replay intro' : 'Try the event demo'}
          </Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

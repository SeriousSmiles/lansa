import { presentationOnly } from '../presentation';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../Icon';
import { art, Avatar, Button, C, fonts, logo, s } from '../ui';
import { tap, useMotion } from '../session';

export const evening = require('../../assets/event-evening.jpg');
const slides = [
  {
    head: 'Your pass to\nLet’s Link.',
    body: 'Arrive at the University of Curaçao with your event pass ready at the door.',
    step: 'Arrive',
  },
  {
    head: 'Remember who\nyou met.',
    body: 'Exchange contact cards with someone at the event. The people you save stay together in LANSA.',
    step: 'Meet',
  },
  {
    head: 'Where do you\ngo from here?',
    body: 'Build a profile to find work, or set up your company to meet talent. Your event connections come with you.',
    step: 'Continue',
  },
];
function WordmarkFilm() {
  const [filmVisible, setFilmVisible] = useState(false);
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
      style={{ width: 120, height: 51, backgroundColor: C.white, overflow: 'hidden' }}
    >
      <Image source={logo} resizeMode="contain" style={{ width: 110, height: 51 }} />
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
          width: 120,
          height: 57,
          top: -3,
          opacity: filmVisible ? 1 : 0,
        }}
      />
    </View>
  );
}
function Orb({ color, diam, x, y }: { color: string; diam: number; x: number; y: number }) {
  return (
    <View
      style={{
        position: 'absolute',
        width: diam,
        height: diam,
        borderRadius: diam / 2,
        backgroundColor: color,
        left: x,
        top: y,
      }}
    />
  );
}
function Scene({
  i,
  w,
  offset,
  motion,
}: {
  i: number;
  w: number;
  offset: Animated.Value;
  motion: boolean;
}) {
  const shift = offset.interpolate({
    inputRange: [w * (i - 1), w * i, w * (i + 1)],
    outputRange: motion ? [34, 0, -34] : [0, 0, 0],
    extrapolate: 'clamp',
  });
  const picture =
    i === 0 ? (
      <>
        <Image source={evening} style={s.fill} />
        <LinearGradient colors={['#101A4400', '#121946BD']} style={StyleSheet.absoluteFill} />
        <View
          style={{
            position: 'absolute',
            top: 17,
            left: 17,
            backgroundColor: C.white,
            borderRadius: 20,
            paddingHorizontal: 13,
            paddingVertical: 7,
          }}
        >
          <Text style={s.badgeText}>Let’s Link</Text>
        </View>
        <Animated.View
          style={[st.ticket, { transform: [{ translateX: shift }, { rotate: '-5deg' }] }]}
        >
          <View>
            <Text style={[s.over, { color: C.ink }]}>Event pass</Text>
            <Text style={[st.print, { fontSize: 23 }]}>Let’s Link</Text>
            <Text style={s.caption}>University of Curaçao</Text>
          </View>
          <View style={st.stub}>
            <Icon name="events" size={30} />
            <Text style={st.mini}>ADMIT ONE</Text>
          </View>
        </Animated.View>
      </>
    ) : i === 1 ? (
      <>
        <Orb color="#FFD2B5" diam={270} x={-110} y={-70} />
        <Orb color="#FFC8B7" diam={260} x={170} y={150} />
        <View
          style={[
            st.idcard,
            { top: '12%', left: '7%', transform: [{ rotate: '-11deg' }], backgroundColor: C.ink },
          ]}
        >
          <Avatar name="Kiara" local="kiara" size={53} />
          <Text style={[st.cardName, { color: C.white }]}>Kiara M.</Text>
          <Text style={[st.mini, { color: '#E0E4FF' }]}>GUEST EXPERIENCE</Text>
        </View>
        <Animated.View
          style={[
            st.idcard,
            { bottom: '10%', right: '6%', transform: [{ translateX: shift }, { rotate: '8deg' }] },
          ]}
        >
          <Avatar name="Milan" local="milan" size={55} />
          <Text style={st.cardName}>Milan P.</Text>
          <View style={s.inline}>
            <Icon name="check" size={16} />
            <Text style={s.badgeText}>Connected</Text>
          </View>
        </Animated.View>
      </>
    ) : (
      <>
        <Orb color="#BFDCD7" diam={290} x={-118} y={-100} />
        <Orb color="#B2DAD4" diam={270} x={190} y={150} />
        <View
          style={[
            st.track,
            { top: '14%', left: '7%', right: '19%', transform: [{ rotate: '-5deg' }] },
          ]}
        >
          <View style={s.inline}>
            <View style={st.monogram}>
              <Icon name="profile" />
            </View>
            <Text style={st.cardName}>My profile</Text>
          </View>
          <View style={st.rule} />
          <Text style={s.caption}>Guest experience · Curaçao</Text>
          <View style={s.tags}>
            <Text style={st.chip}>Hospitality</Text>
            <Text style={st.chip}>English</Text>
          </View>
        </View>
        <Animated.View
          style={[
            st.track,
            {
              bottom: '9%',
              left: '24%',
              right: '5%',
              backgroundColor: C.ink,
              transform: [{ translateX: shift }, { rotate: '6deg' }],
            },
          ]}
        >
          <View style={s.inline}>
            <Icon name="company" color="#FFC273" />
            <Text style={[st.cardName, { color: C.white }]}>My company</Text>
          </View>
          <Text style={[s.caption, { color: '#E2E6FA' }]}>Find your next teammate</Text>
          <View style={[st.rule, { backgroundColor: '#59609C' }]} />
        </Animated.View>
      </>
    );
  return (
    <View
      style={[st.scene, { backgroundColor: i === 1 ? '#FFE9DD' : i === 2 ? '#DBF0E9' : C.ink }]}
    >
      {picture}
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
  const [i, setI] = useState(0),
    [width, setWidth] = useState(Math.min(useWindowDimensions().width, 520)),
    insets = useSafeAreaInsets(),
    motion = useMotion();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null),
    value = useRef(new Animated.Value(0)).current;
  const move = (n: number) => {
    tap();
    setI(n);
    scroll.current?.scrollTo({ x: n * width, animated: motion });
  };
  useEffect(() => {
    scroll.current?.scrollTo({ x: i * width, animated: false });
  }, [width]);
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ flex: 1, paddingTop: insets.top, backgroundColor: C.white }}
    >
      <View style={[st.top, { paddingHorizontal: 22 }]}>
        {motion ? (
          <WordmarkFilm />
        ) : (
          <Image source={logo} resizeMode="contain" style={{ width: 110, height: 40 }} />
        )}
        {i < 2 ? (
          <Pressable accessibilityRole="button" onPress={() => move(2)} style={st.quiet}>
            <Text style={s.badgeText}>Skip intro</Text>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={presentationOnly ? () => move(0) : signIn}
            style={st.quiet}
          >
            <Text style={s.badgeText}>{presentationOnly ? 'Replay intro' : 'Sign in'}</Text>
          </Pressable>
        )}
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, paddingBottom: Math.max(16, insets.bottom) }}
      >
        <Animated.ScrollView
          ref={scroll}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          style={{ flexGrow: 0 }}
          onMomentumScrollEnd={(e) =>
            setI(Math.max(0, Math.min(2, Math.round(e.nativeEvent.contentOffset.x / width))))
          }
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: value } } }], {
            useNativeDriver: Platform.OS !== 'web',
            listener: (e: any) => {
              const pos = e.nativeEvent.contentOffset.x / width;
              if (Math.abs(pos - Math.round(pos)) < 0.018)
                setI(Math.max(0, Math.min(2, Math.round(pos))));
            },
          })}
        >
          {slides.map((item, idx) => (
            <View key={item.step} style={{ width, paddingHorizontal: 16, paddingTop: 6 }}>
              <Scene i={idx} w={width} offset={value} motion={motion} />
            </View>
          ))}
        </Animated.ScrollView>
        <View style={{ paddingHorizontal: 24, paddingVertical: 19, gap: 9, flexGrow: 1 }}>
          <View style={[s.inline, { justifyContent: 'space-between' }]}>
            <Text style={s.over}>{slides[i].step}</Text>
            <View style={s.inline}>
              {slides.map((_, n) => (
                <Pressable
                  key={n}
                  accessibilityRole="button"
                  accessibilityLabel={'Introduction ' + (n + 1)}
                  onPress={() => move(n)}
                  hitSlop={4}
                  style={{ paddingVertical: 7 }}
                >
                  <View
                    style={{
                      width: i === n ? 23 : 7,
                      height: 6,
                      borderRadius: 4,
                      backgroundColor: i === n ? C.ink : '#D7D7DF',
                    }}
                  />
                </Pressable>
              ))}
            </View>
          </View>
          <Text accessibilityRole="header" style={[s.title, { fontSize: 40, lineHeight: 42 }]}>
            {slides[i].head}
          </Text>
          <Text style={s.body}>{slides[i].body}</Text>
        </View>
        <View style={{ paddingHorizontal: 22, gap: 5 }}>
          <Button
            label={i < 2 ? 'Next' : 'Try the event demo'}
            icon={i < 2 ? 'chevron' : 'events'}
            onPress={() => (i < 2 ? move(i + 1) : startDemo())}
          />
          {i === 2 && !presentationOnly ? (
            <Button tone="light" label="Open my live event" onPress={signIn} />
          ) : null}
          {!presentationOnly ? (
            <Button
              tone="plain"
              small
              label="I have an event invitation"
              icon="link"
              onPress={invite}
            />
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
const st = StyleSheet.create({
  top: { height: 61, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  quiet: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
  scene: { height: 288, overflow: 'hidden', borderRadius: 27 },
  ticket: {
    position: 'absolute',
    bottom: '12%',
    left: '7%',
    right: '7%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    backgroundColor: '#FFF9EE',
    padding: 15,
  },
  print: { fontFamily: fonts.title, color: C.ink, letterSpacing: -0.7 },
  stub: {
    borderLeftWidth: 1,
    borderColor: '#CECAC1',
    borderStyle: 'dashed',
    paddingLeft: 13,
    alignItems: 'center',
    gap: 4,
  },
  mini: { fontFamily: fonts.strong, fontSize: 9, letterSpacing: 1, color: C.ink },
  idcard: {
    width: '48%',
    position: 'absolute',
    gap: 7,
    borderRadius: 19,
    paddingHorizontal: 14,
    paddingVertical: 15,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: '#21275F13',
  },
  cardName: { color: C.ink, fontSize: 20, fontFamily: fonts.head, letterSpacing: -0.5 },
  track: {
    position: 'absolute',
    backgroundColor: C.white,
    padding: 16,
    gap: 9,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#21275F12',
  },
  rule: { height: 3, backgroundColor: C.sky, borderRadius: 3, width: '83%' },
  monogram: {
    width: 35,
    height: 35,
    borderRadius: 12,
    backgroundColor: C.peach,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    fontFamily: fonts.strong,
    fontSize: 10,
    color: C.ink,
    backgroundColor: C.sea,
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 7,
  },
});

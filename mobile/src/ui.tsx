import React, { useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  type ImageSourcePropType,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  RefreshControl,
  Alert,
} from 'react-native';
import { BrandLoader } from './BrandLoader';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type LansaIconName } from './Icon';
import { initials, type Art } from './model';
import { useMotion, useNav, useWorkspace } from './session';

export const C = {
  ink: '#191F71',
  dark: '#171B38',
  body: '#393B52',
  muted: '#636578',
  line: '#E6E5EC',
  white: '#FFFFFF',
  canvas: '#FAF9F7',
  peach: '#FFE7DA',
  mango: '#FF9F1C',
  coral: '#F2667A',
  lagoon: '#1FB5AC',
  sea: '#DDF4EE',
  sky: '#E6EDFF',
  blue: '#2865C6',
  orange: '#F47654',
  soft: '#F1F0F6',
  red: '#9C3546',
  green: '#126654',
};
export const fonts = {
  title: 'Urbanist800',
  head: 'Urbanist700',
  body: 'Public400',
  strong: 'Public600',
};
export const art: Record<Art, ImageSourcePropType> = {
  willemstad: require('../assets/willemstad.jpg'),
  welcome: require('../assets/welcome.jpg'),
  hospitality: require('../assets/hospitality.jpg'),
  digital: require('../assets/digital.jpg'),
  office: require('../assets/office.jpg'),
  kiara: require('../assets/kiara.jpg'),
  milan: require('../assets/milan.jpg'),
  ayla: require('../assets/ayla.jpg'),
  team: require('../assets/team.jpg'),
};
export const logo = require('../assets/lansa-logo.png');
export function Photo({
  remote,
  local,
  style,
  label,
}: {
  remote?: string | null;
  local?: Art;
  style?: any;
  label?: string;
}) {
  const [failed, setFailed] = React.useState<string | null>(null);
  const image =
    remote && /^https:\/\//i.test(remote) && remote !== failed
      ? { uri: remote }
      : local
        ? art[local]
        : undefined;
  return image ? (
    <Image
      source={image}
      onError={() => {
        if (remote) setFailed(remote);
      }}
      accessibilityLabel={label}
      accessible={!!label}
      resizeMode="cover"
      style={style}
    />
  ) : (
    <View
      style={[style, { backgroundColor: C.sky, alignItems: 'center', justifyContent: 'center' }]}
    >
      <Icon name="company" size={34} />
    </View>
  );
}
export function Avatar({
  name,
  remote,
  local,
  size = 46,
}: {
  name: string;
  remote?: string | null;
  local?: Art;
  size?: number;
}) {
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => setFailed(false), [remote]);
  const source =
    remote && /^https:\/\//i.test(remote) && !failed ? { uri: remote } : local ? art[local] : null;
  const style = { width: size, height: size, borderRadius: size / 2 };
  if (source)
    return (
      <Image source={source} onError={() => setFailed(true)} resizeMode="cover" style={style} />
    );
  return (
    <View
      style={[style, { alignItems: 'center', justifyContent: 'center', backgroundColor: C.peach }]}
    >
      <Text style={{ color: C.ink, fontFamily: fonts.head, fontSize: size * 0.34 }}>
        {initials(name)}
      </Text>
    </View>
  );
}
export function Button({
  label,
  onPress,
  icon,
  tone = 'primary',
  disabled = false,
  busy = false,
  small = false,
}: {
  label: string;
  onPress: () => void;
  icon?: LansaIconName;
  tone?: 'primary' | 'soft' | 'light' | 'plain' | 'danger';
  disabled?: boolean;
  busy?: boolean;
  small?: boolean;
}) {
  const color = tone === 'primary' ? C.white : tone === 'danger' ? C.red : C.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        {
          minHeight: small ? 42 : 50,
          paddingHorizontal: small ? 14 : 18,
          backgroundColor:
            tone === 'primary'
              ? C.ink
              : tone === 'soft'
                ? C.sky
                : tone === 'light'
                  ? C.white
                  : tone === 'danger'
                    ? '#FFEBED'
                    : 'transparent',
          opacity: disabled ? 0.48 : pressed ? 0.78 : 1,
          borderWidth: tone === 'light' ? 1 : 0,
          borderColor: C.line,
        },
      ]}
    >
      {busy ? (
        <ActivityIndicator color={color} size="small" />
      ) : icon ? (
        <Icon name={icon} size={18} color={color} />
      ) : null}
      <Text
        style={{ color, fontFamily: fonts.strong, fontSize: small ? 13 : 15, textAlign: 'center' }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
export function Round({
  name,
  label,
  onPress,
}: {
  name: LansaIconName;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [s.round, { opacity: pressed ? 0.65 : 1 }]}
    >
      <Icon name={name} />
    </Pressable>
  );
}
export function Header({ title, back = false }: { title?: string; back?: boolean }) {
  const nav = useNav(),
    { repo } = useWorkspace();
  return (
    <View style={s.header}>
      <View style={s.inline}>
        {back ? <Round name="back" label="Back" onPress={() => nav.goBack()} /> : null}
        {title ? (
          <Text numberOfLines={1} accessibilityRole="header" style={s.headerTitle}>
            {title}
          </Text>
        ) : (
          <Image
            source={logo}
            resizeMode="contain"
            accessibilityLabel="LANSA"
            style={{ width: 97, height: 35 }}
          />
        )}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={repo.isDemo ? 'Demo controls' : 'Account settings'}
        onPress={() => nav.navigate('Account')}
        style={({ pressed }) => [
          s.badge,
          { backgroundColor: repo.isDemo ? C.peach : C.sky, opacity: pressed ? 0.65 : 1 },
        ]}
      >
        <View style={[s.dot, { backgroundColor: repo.isDemo ? C.orange : C.blue }]} />
        <Text style={s.badgeText}>{repo.isDemo ? 'Demo' : 'Account'}</Text>
      </Pressable>
    </View>
  );
}
export function Screen({
  children,
  title,
  back = false,
  refresh,
  fixed = false,
  hideHeader = false,
}: {
  children: React.ReactNode;
  title?: string;
  back?: boolean;
  refresh?: () => void;
  fixed?: boolean;
  hideHeader?: boolean;
}) {
  const ins = useSafeAreaInsets(),
    nav = useNav();
  return (
    <View style={{ flex: 1, paddingTop: ins.top, backgroundColor: C.canvas }}>
      {!hideHeader ? <Header title={title} back={back || nav.canGoBack()} /> : null}
      {fixed ? (
        children
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          refreshControl={
            refresh ? (
              <RefreshControl refreshing={false} onRefresh={refresh} tintColor={C.ink} />
            ) : undefined
          }
          contentContainerStyle={[
            s.content,
            { paddingBottom: back ? Math.max(30, ins.bottom + 16) : 28 },
          ]}
        >
          {children}
        </ScrollView>
      )}
    </View>
  );
}
export function Hero({
  image,
  over,
  title,
  detail,
  onPress,
  cta,
}: {
  image: Art;
  over: string;
  title: string;
  detail?: string;
  onPress?: () => void;
  cta?: string;
}) {
  return (
    <Pressable
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      style={({ pressed }) => [s.hero, { opacity: pressed ? 0.9 : 1 }]}
    >
      <Image source={art[image]} style={s.fill} resizeMode="cover" />
      <LinearGradient
        colors={['rgba(14,24,56,0.02)', 'rgba(14,24,56,0.39)', 'rgba(13,19,51,0.94)']}
        locations={[0, 0.36, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={{ gap: 5 }}>
        <Text style={[s.over, { color: '#FFE8BA' }]}>{over}</Text>
        <Text style={s.heroTitle}>{title}</Text>
        {detail ? <Text style={s.heroDetail}>{detail}</Text> : null}
        {cta ? (
          <View style={[s.inline, { marginTop: 7 }]}>
            <Text style={[s.badgeText, { color: C.white, fontSize: 14 }]}>{cta}</Text>
            <Icon name="chevron" color={C.white} size={16} />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}
export function Tag({ label, color = C.sea }: { label: string; color?: string }) {
  return (
    <View style={[s.tag, { backgroundColor: color }]}>
      <Text style={s.tagText}>{label}</Text>
    </View>
  );
}
export function Row({
  icon,
  title,
  detail,
  onPress,
  tint = C.peach,
  avatar,
  end,
}: {
  icon?: LansaIconName;
  title: string;
  detail?: string;
  onPress?: () => void;
  tint?: string;
  avatar?: React.ReactNode;
  end?: React.ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [s.row, { opacity: pressed ? 0.72 : 1 }]}
    >
      {avatar ||
        (icon ? (
          <View style={[s.rowIcon, { backgroundColor: tint }]}>
            <Icon name={icon} />
          </View>
        ) : null)}
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={s.rowTitle}>{title}</Text>
        {detail ? (
          <Text numberOfLines={2} style={s.caption}>
            {detail}
          </Text>
        ) : null}
      </View>
      {end || (onPress ? <Icon name="chevron" size={16} /> : null)}
    </Pressable>
  );
}
export function Notice({ text, error = false }: { text?: string; error?: boolean }) {
  if (!text) return null;
  return (
    <View
      accessibilityRole={error ? 'alert' : undefined}
      accessibilityLiveRegion="polite"
      style={[s.notice, { backgroundColor: error ? '#FBE8E9' : C.sea }]}
    >
      <Text style={[s.noteText, { color: error ? C.red : C.green }]}>{text}</Text>
    </View>
  );
}
export function State({
  loading,
  error,
  empty,
  onRetry,
}: {
  loading?: boolean;
  error?: string;
  empty?: string;
  onRetry?: () => void;
}) {
  if (loading)
    return (
      <View style={s.state}>
        <BrandLoader />
        <Text style={s.caption}>Loading…</Text>
      </View>
    );
  if (!error && !empty) return null;
  return (
    <View style={s.state}>
      <Icon name={error ? 'refresh' : 'discover'} size={28} />
      <Text style={[s.body, { textAlign: 'center' }]}>{error || empty}</Text>
      {onRetry ? <Button small tone="light" label="Refresh" onPress={onRetry} /> : null}
    </View>
  );
}
export function Fade({ children }: { children: React.ReactNode }) {
  const value = useRef(new Animated.Value(0)).current,
    motion = useMotion();
  React.useEffect(() => {
    if (!motion) {
      value.setValue(1);
      return;
    }
    const anim = Animated.timing(value, {
      toValue: 1,
      duration: 190,
      useNativeDriver: Platform.OS !== 'web',
    });
    anim.start();
    return () => anim.stop();
  }, [motion, value]);
  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: value,
        transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}
export function web(path: string) {
  void Linking.openURL('https://lansa.online' + path).catch(() =>
    Alert.alert('Could not open LANSA', 'Open lansa.online in your browser.'),
  );
}
export const s = StyleSheet.create({
  content: { paddingHorizontal: 18, paddingTop: 13, gap: 16 },
  header: {
    height: 56,
    paddingHorizontal: 17,
    backgroundColor: C.canvas,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerTitle: { fontFamily: fonts.head, fontSize: 22, color: C.dark, flexShrink: 1 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 38,
    gap: 6,
    borderRadius: 99,
    paddingHorizontal: 13,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  badgeText: { fontFamily: fonts.strong, fontSize: 12, color: C.ink },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.line,
  },
  title: {
    fontFamily: fonts.title,
    fontSize: 34,
    lineHeight: 38,
    color: C.dark,
    letterSpacing: -1.3,
  },
  h2: { fontFamily: fonts.head, fontSize: 22, color: C.dark, letterSpacing: -0.6 },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: C.body },
  caption: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: C.muted },
  over: {
    fontFamily: fonts.strong,
    fontSize: 11,
    letterSpacing: 1.6,
    color: C.blue,
    textTransform: 'uppercase',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 16,
  },
  hero: {
    height: 224,
    padding: 20,
    borderRadius: 25,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    backgroundColor: C.ink,
  },
  fill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  heroTitle: {
    fontFamily: fonts.title,
    fontSize: 32,
    lineHeight: 34,
    letterSpacing: -1,
    color: C.white,
  },
  heroDetail: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: C.white },
  tag: { alignSelf: 'flex-start', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6 },
  tagText: { fontFamily: fonts.strong, color: C.ink, fontSize: 12 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  panel: {
    backgroundColor: C.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.line,
    padding: 16,
    gap: 10,
  },
  group: {
    backgroundColor: C.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.line,
    paddingHorizontal: 12,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 62 },
  rowTitle: { fontFamily: fonts.head, fontSize: 17, lineHeight: 20, color: C.dark },
  rowIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notice: { borderRadius: 14, padding: 12 },
  noteText: { fontFamily: fonts.strong, fontSize: 13, lineHeight: 19 },
  state: { alignItems: 'center', padding: 22, gap: 10, backgroundColor: C.white, borderRadius: 18 },
  input: {
    backgroundColor: C.white,
    borderColor: '#C9CAD5',
    borderWidth: 1,
    borderRadius: 14,
    minHeight: 50,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: fonts.body,
    fontSize: 16,
    color: C.dark,
  },
});

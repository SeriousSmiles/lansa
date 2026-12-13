import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, C, fonts, Notice, Round, s } from '../ui';
import { Icon } from '../Icon';
import { useAction, tap } from '../session';
import { Reference } from '../reference/Reference';
import { useWorkflow } from '../workflows/Workflow';
import { liveReference, rehearsalReference } from './referenceEvent';
import { inviteSlug, sampleEvent, sampleToken, type Campaign, type Events } from './store';
import { shareCard } from './shareCard';
import type { Role } from '../model';

type Props = {
  service: Events;
  initialEvent: Campaign | null;
  rememberEvent: (event: Campaign) => void;
  email?: string;
  uid?: string;
  confirmedAt?: string;
  initialPage?: 'events' | 'contacts';
  accountReady?: boolean;
  accountRole?: Role;
  exit: () => Promise<void>;
  continueAs: (role: Role, displayName: string, detail: string) => Promise<'opened' | 'onboarding'>;
  resume: () => Promise<void>;
};

const roleCards = [
  {
    role: 'seeker' as const,
    label: 'Build my seeker profile',
    body: 'Show the people you met what you can do.',
    photo: require('../../surfaces/media/journey-seeker-cv.jpg'),
  },
  {
    role: 'employer' as const,
    label: 'Set up my hiring workspace',
    body: 'Introduce your company and meet people you could hire.',
    photo: require('../../assets/team.jpg'),
  },
];

export function EventHub(props: Props) {
  const { service } = props,
    insets = useSafeAreaInsets(),
    act = useAction(),
    workflow = useWorkflow();
  const [active, setActive] = useState<Campaign | null>(
    props.initialEvent || (service.demo ? sampleEvent : null),
  );
  const first =
    props.initialPage === 'contacts'
      ? '/connections'
      : props.initialPage === 'events' || !active
        ? '/events'
        : '/e/' + active.slug;
  const [entry, setEntry] = useState({ path: first, visit: 0 });
  const current = useRef(first);
  const [panel, setPanel] = useState<'career' | 'invite' | null>(null);
  const [invite, setInvite] = useState('');
  const [role, setRole] = useState<Role | null>(null),
    [detail, setDetail] = useState(''),
    [onboarding, setOnboarding] = useState(false);
  const [camera, setCamera] = useState(false),
    [permission, requestPermission] = useCameraPermissions();
  const scanResult = useRef<((text: string | null) => void) | null>(null);
  const reference = useMemo(
    () => (props.uid ? liveReference(props.uid) : rehearsalReference(service)),
    [service, props.uid],
  );

  function route(path: string) {
    current.current = path;
    act.clearError();
    setPanel(null);
    setEntry((e) => ({ path, visit: e.visit + 1 }));
  }
  function finishCamera(text: string | null) {
    const finish = scanResult.current;
    scanResult.current = null;
    setCamera(false);
    finish?.(text);
  }
  useEffect(
    () => () => {
      scanResult.current?.(null);
    },
    [],
  );
  useEffect(() => {
    if (props.initialPage || props.initialEvent || service.demo) return;
    let valid = true;
    service
      .list()
      .then(({ mine }) => {
        if (valid && current.current === '/events' && mine.length === 1) {
          props.rememberEvent(mine[0]);
          setActive(mine[0]);
          route('/e/' + mine[0].slug);
        }
      })
      .catch(() => {});
    return () => {
      valid = false;
    };
  }, [service, props.initialPage, props.initialEvent]);
  async function openEvent(path: string, slug: string) {
    const e = active?.slug === slug ? active : await service.invite(slug);
    props.rememberEvent(e);
    setActive(e);
    route(path);
  }
  function career() {
    if (props.accountReady) return act.run(props.resume);
    setRole(null);
    setDetail('');
    setOnboarding(false);
    setPanel('career');
  }
  function back() {
    if (camera) finishCamera(null);
    else if (panel) {
      setPanel(null);
      act.clearError();
    } else {
      const path = current.current.split('?')[0];
      if (/\/(scan|card)$/.test(path)) route(path.replace(/\/(scan|card)$/, '/pass'));
      else if (path === '/events' || (service.demo && path === '/e/' + sampleEvent.slug))
        void act.run(props.exit);
      else route('/events');
    }
    return true;
  }
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', back);
    return () => sub.remove();
  });
  async function navigate(path: string) {
    const eventPath = /^\/e\/([a-z0-9-]+)(?:\/(?:pass|card|scan))?(?:\?.*)?$/.exec(path);
    if (eventPath) return openEvent(path, eventPath[1]);
    if (/^\/(events|connections)(?:\?|$)/.test(path)) return route(path);
    if (/^\/(onboarding|dashboard|employer-dashboard)(?:[/?]|$)/.test(path)) {
      await career();
      return;
    }
    if (!path.startsWith('/') || path.startsWith('//'))
      throw new Error('This link is unavailable.');
    const before = entry.path;
    workflow({ path, title: 'LANSA', demo: service.demo, onReturn: () => route(before) });
  }
  const state = {
    path: entry.path,
    demo: service.demo,
    complete: props.accountReady,
    role: props.accountRole === 'seeker' ? 'job_seeker' : props.accountRole,
    user: {
      id: props.uid || 'demo-event-member',
      email: props.email || 'kiara@example.test',
      email_confirmed_at: props.confirmedAt || (service.demo ? '2026-01-01T12:00:00Z' : undefined),
      user_metadata: service.demo ? { first_name: 'Kiara', last_name: 'Martis' } : {},
    },
  };
  if (panel) {
    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, paddingTop: insets.top, backgroundColor: C.canvas }}
      >
        <View style={s.header}>
          <Round name="back" label="Back" onPress={back} />
          <Text style={s.headerTitle}>{panel === 'invite' ? 'Invitation' : 'Explore LANSA'}</Text>
          <View style={{ width: 40 }} />
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[s.content, { gap: 16, paddingBottom: insets.bottom + 24 }]}
        >
          <Notice error text={act.error} />
          {panel === 'invite' ? (
            <>
              <Text style={s.title}>Open your event.</Text>
              <Text style={s.body}>Paste the invitation your organizer shared.</Text>
              <TextInput
                value={invite}
                onChangeText={setInvite}
                accessibilityLabel="Event invitation"
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="https://lansa.online/e/…"
                style={s.input}
              />
              <Button
                label="Open invitation"
                busy={act.busy}
                disabled={!inviteSlug(invite)}
                onPress={() =>
                  void act.run(() => openEvent('/e/' + inviteSlug(invite), inviteSlug(invite)!))
                }
              />
            </>
          ) : (
            <>
              <Text style={s.title}>
                {role
                  ? role === 'seeker'
                    ? 'Your professional profile'
                    : 'Your company workspace'
                  : 'Where do you want to go next?'}
              </Text>
              {!role ? (
                roleCards.map((card) => (
                  <Pressable
                    key={card.role}
                    accessibilityLabel={card.label}
                    accessibilityRole="button"
                    onPress={() => {
                      tap();
                      setRole(card.role);
                    }}
                    style={({ pressed }) => ({
                      backgroundColor: C.white,
                      borderRadius: 20,
                      overflow: 'hidden',
                      borderWidth: 1,
                      borderColor: C.line,
                      opacity: pressed ? 0.9 : 1,
                    })}
                  >
                    <Image
                      source={card.photo}
                      style={{ width: '100%', height: 128 }}
                      resizeMode="cover"
                    />
                    <View
                      style={{ padding: 18, flexDirection: 'row', gap: 12, alignItems: 'center' }}
                    >
                      <View style={{ flex: 1, gap: 5 }}>
                        <Text style={{ fontFamily: fonts.title, fontSize: 22, color: C.ink }}>
                          {card.label}
                        </Text>
                        <Text style={s.body}>{card.body}</Text>
                      </View>
                      <Icon name="chevron" size={22} color={C.ink} />
                    </View>
                  </Pressable>
                ))
              ) : (
                <>
                  {service.demo ? (
                    <>
                      <Text style={s.body}>
                        {role === 'seeker'
                          ? 'What would you like people to know you for?'
                          : 'Which company are you representing?'}
                      </Text>
                      <TextInput
                        style={s.input}
                        accessibilityLabel={
                          role === 'seeker' ? 'Professional title' : 'Company name'
                        }
                        placeholder={
                          role === 'seeker' ? 'e.g. Hospitality student' : 'e.g. Kaya House'
                        }
                        value={detail}
                        onChangeText={setDetail}
                      />
                    </>
                  ) : (
                    <Text style={s.body}>Continue with your LANSA account to complete setup.</Text>
                  )}
                  <Button
                    label={service.demo ? 'Open my workspace' : 'Continue account setup'}
                    busy={act.busy}
                    disabled={service.demo && !detail.trim()}
                    onPress={() =>
                      void act.run(async () => {
                        const ticket = active ? await service.ticket(active) : null;
                        const name = ticket
                          ? [ticket.first, ticket.last].join(' ')
                          : service.demo
                            ? 'Kiara Martis'
                            : '';
                        setOnboarding(
                          (await props.continueAs(role, name, detail.trim())) === 'onboarding',
                        );
                      })
                    }
                  />
                  {onboarding && (
                    <Button
                      label="I’ve completed setup"
                      tone="light"
                      onPress={() => void act.run(props.resume)}
                    />
                  )}
                  <Button
                    label="Choose another path"
                    tone="plain"
                    onPress={() => {
                      setRole(null);
                      setDetail('');
                      setOnboarding(false);
                    }}
                  />
                </>
              )}
              <Button label="Back to the event" tone="plain" onPress={back} />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }
  return (
    <View
      style={{
        flex: 1,
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
        backgroundColor: C.white,
      }}
    >
      {act.error ? <Notice error text={act.error} /> : null}
      <Reference
        key={entry.visit}
        state={state}
        handle={async (action, args) => {
          if (action === 'location') {
            current.current = String(args.path);
            return;
          }
          if (action === 'navigate') return navigate(String(args.path));
          if (action === 'mobileNavigation') {
            if (args.to === 'career') {
              await career();
              return;
            }
            if (args.to === 'invite') {
              setPanel('invite');
              return;
            }
            if (args.to === 'events') {
              route('/events');
              return;
            }
          }
          if (action === 'exit') return props.exit();
          if (action === 'vcard') return shareCard(args.data, args.name);
          if (action === 'sample' && service.demo) return sampleToken;
          if (action === 'camera') {
            if (scanResult.current) throw new Error('The camera is already open.');
            const access = permission?.granted ? permission : await requestPermission();
            if (!access.granted)
              throw new Error(
                'Camera access is off. Upload a QR photo or paste the contact link below.',
              );
            return new Promise<string | null>((finish) => {
              scanResult.current = finish;
              setCamera(true);
            });
          }
          if (action === 'openContact') {
            if (
              !/^(?:tel:\+?[0-9 ()-]+|mailto:[^\s?]+@[^\s?]+|https:\/\/wa\.me\/\d+)$/i.test(
                args.href,
              )
            )
              throw new Error('Invalid contact link.');
            await Linking.openURL(args.href);
            return;
          }
          return reference.request(active, action, args);
        }}
      />
      <Modal
        visible={camera}
        animationType="fade"
        onRequestClose={() => finishCamera(null)}
        presentationStyle="fullScreen"
      >
        {camera && (
          <View style={{ flex: 1, backgroundColor: '#10132a', paddingTop: insets.top }}>
            <View
              style={{
                padding: 20,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Text style={[s.headerTitle, { color: '#fff' }]}>Scan a connection card</Text>
              <Button label="Close" small tone="light" onPress={() => finishCamera(null)} />
            </View>
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              <CameraView
                style={{ position: 'absolute', width: '100%', height: '100%' }}
                facing="back"
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                onMountError={() => finishCamera(null)}
                onBarcodeScanned={(e) => {
                  if (scanResult.current) {
                    tap();
                    finishCamera(e.data);
                  }
                }}
              />
              <View
                pointerEvents="none"
                style={{
                  width: '69%',
                  aspectRatio: 1,
                  borderRadius: 24,
                  borderColor: '#fff',
                  borderWidth: 2,
                }}
              />
            </View>
          </View>
        )}
      </Modal>
    </View>
  );
}

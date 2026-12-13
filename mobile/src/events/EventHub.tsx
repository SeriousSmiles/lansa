import { shareCard } from './shareCard';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  BackHandler,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { classifyScan } from './codes';
import {
  inviteSlug,
  sampleEvent,
  sampleToken,
  type Campaign,
  type Contact,
  type Events,
  type Ticket,
} from './store';
import { Avatar, Button, C, Fade, logo, Notice, Round, Row, s, State, Tag } from '../ui';
import { tap, useAction, reason } from '../session';
import { Reference } from '../reference/Reference';
import { liveReference, rehearsalReference } from './referenceEvent';
import { useWorkflow } from '../workflows/Workflow';
import type { Role } from '../model';

type Page =
  | 'events'
  | 'wallet'
  | 'join'
  | 'pass'
  | 'card'
  | 'scan'
  | 'person'
  | 'contacts'
  | 'continue';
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
  onDirect?: () => void;
  exit: () => Promise<void>;
  continueAs: (role: Role, displayName: string, detail: string) => Promise<'opened' | 'onboarding'>;
  resume: () => Promise<void>;
};
export function EventHub(props: Props) {
  const { service, rememberEvent } = props,
    ins = useSafeAreaInsets(),
    act = useAction();
  const [active, setActive] = useState<Campaign | null>(
      props.initialEvent ?? (service.demo ? sampleEvent : null),
    ),
    [page, setPage] = useState<Page>(props.initialPage || (active ? 'wallet' : 'events'));
  const workflow = useWorkflow();
  const reference = React.useMemo(
    () => (props.uid ? liveReference(props.uid) : rehearsalReference(service)),
    [service, props.uid],
  );
  const latestPath = useRef('');
  const [events, setEvents] = useState<{ mine: Campaign[]; open: Campaign[] }>(),
    [ticket, setTicket] = useState<Ticket | null>(null),
    [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true),
    [failure, setFailure] = useState(''),
    [notice, setNotice] = useState(''),
    [invite, setInvite] = useState('');
  const [value, setValue] = useState(''),
    [camera, setCamera] = useState(false),
    [permission, request] = useCameraPermissions(),
    [picked, setPicked] = useState<Contact | null>(null),
    [fromScan, setFromScan] = useState(false),
    [wasSaved, setWasSaved] = useState(false);
  const [career, setCareer] = useState<Role | null>(null),
    [detail, setDetail] = useState(''),
    [handedOff, setHandedOff] = useState(false),
    [previous, setPrevious] = useState<Page>('wallet');
  const gate = useRef(false),
    firstVisit = useRef(!active),
    seq = useRef(0),
    scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const reload = useCallback(async () => {
    const n = ++seq.current;
    try {
      const [list, people, registration] = await Promise.allSettled([
        service.list(),
        service.contacts(),
        active ? service.ticket(active) : Promise.resolve(null),
      ]);
      if (n !== seq.current) return;
      if (list.status === 'fulfilled') {
        setEvents(list.value);
        if (firstVisit.current) {
          firstVisit.current = false;
          if (!props.initialPage && !active && list.value.mine.length === 1) {
            const onlyEvent = list.value.mine[0];
            rememberEvent(onlyEvent);
            setActive(onlyEvent);
            setPage('wallet');
            return;
          }
        }
      }
      if (people.status === 'fulfilled') setContacts(people.value);
      if (registration.status === 'fulfilled') {
        const t = registration.value;
        setTicket(t);
      }
      const required = active ? registration : list;
      if (required.status === 'rejected') throw required.reason;
      setFailure(
        people.status === 'rejected'
          ? 'Your saved contacts could not refresh. Pull down to retry.'
          : '',
      );
    } catch (e) {
      if (n === seq.current) setFailure(reason(e));
    } finally {
      if (n === seq.current) setLoading(false);
    }
  }, [service, active, rememberEvent]);
  useEffect(() => {
    setLoading(true);
    void reload();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void reload();
    });
    return () => {
      seq.current++;
      sub.remove();
    };
  }, [reload]);
  function go(next: Page) {
    act.clearError();
    setNotice('');
    setCamera(false);
    gate.current = false;
    setPage(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  function open(e: Campaign) {
    rememberEvent(e);
    setTicket(null);
    setLoading(true);
    setActive(e);
    setPicked(null);
    setWasSaved(false);
    setHandedOff(false);
    go('wallet');
    if (active?.id === e.id) void reload();
  }
  const back = () => {
    if (page === 'wallet' && latestPath.current.includes('/card')) {
      go('pass');
      return true;
    }
    if (page === 'events' || (page === 'wallet' && service.demo)) {
      void act.run(props.exit);
      return true;
    }
    if (page === 'wallet') go('events');
    else if (page === 'person') go(fromScan ? 'scan' : 'contacts');
    else if (page === 'continue') go(previous);
    else go('wallet');
    return true;
  };
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', back);
    return () => sub.remove();
  });
  const enterCareer = () => {
    setPrevious(page);
    setCareer(null);
    setHandedOff(false);
    setDetail('');
    go('continue');
  };
  const scan = async (raw: string, usingCamera: boolean) => {
    if (gate.current || !active) return;
    gate.current = true;
    setCamera(false);
    await act.run(async () => {
      const result = classifyScan(raw);
      if (result.kind === 'pass' || raw.startsWith('LANSA-DEMO-ADMISSION'))
        throw new Error('That is an admission pass. Ask the person to show their contact card.');
      if (result.kind !== 'contact')
        throw new Error('Scan a LANSA event contact card or paste its sharing link.');
      const person = await service.preview(active, result.token);
      setPicked({ ...person, token: result.token });
      setFromScan(true);
      setWasSaved(!!person.connected);
      setValue(usingCamera ? 'scan' : 'link');
      go('person');
    });
    gate.current = false;
  };
  const selected = active,
    me = ticket ? [ticket.first, ticket.last].join(' ') : '';
  const pageTitle: Record<Page, string> = {
    events: 'My events',
    wallet: 'Event',
    join: 'Register',
    pass: 'Admission pass',
    card: 'My contact card',
    scan: 'Scan a card',
    person: 'Contact',
    contacts: 'People I met',
    continue: 'Continue in LANSA',
  };
  const journey = (
    <View style={[s.panel, { backgroundColor: C.sky }]}>
      <Text style={s.over}>After the event</Text>
      <Text style={s.h2}>Keep the conversation going.</Text>
      <Text style={s.body}>
        Give your new contacts a professional profile to visit, or set up a place to hire.
      </Text>
      <Button label="Explore LANSA" icon="chevron" onPress={enterCareer} />
    </View>
  );
  const selectedContacts = contacts.filter((c) => !selected || c.slug === selected.slug);
  if (selected && ['wallet', 'pass', 'card', 'join'].includes(page)) {
    const base = '/e/' + selected.slug;
    const path = page === 'card' ? base + '/card' : page === 'pass' ? base + '/pass' : base;
    const uid = props.uid || 'demo-event-member';
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: C.white,
          paddingTop: ins.top,
          paddingBottom: ins.bottom,
        }}
      >
        <Reference
          key={path}
          state={{
            path,
            demo: service.demo,
            complete: props.accountReady,
            role: props.accountRole === 'seeker' ? 'job_seeker' : props.accountRole,
            user: {
              id: uid,
              email: props.email || 'kiara@example.test',
              email_confirmed_at:
                props.confirmedAt || (service.demo ? '2026-01-01T12:00:00Z' : undefined),
              user_metadata: service.demo ? { first_name: 'Kiara', last_name: 'Martis' } : {},
            },
          }}
          handle={async (action, args) => {
            if (action === 'location') {
              latestPath.current = String(args.path);
              return;
            }
            if (action === 'vcard') {
              await shareCard(args.data, args.name);
              return;
            }
            if (action === 'exit') {
              await props.exit();
              return;
            }
            if (action === 'navigate') {
              const next = String(args.path);
              if (next === base + '/scan') {
                go('scan');
                return;
              }
              if (next.startsWith('/connections')) {
                await reload();
                go('contacts');
                return;
              }
              if (next === '/events') {
                go('events');
                return;
              }
              if (
                next.startsWith('/onboarding') ||
                next === '/dashboard' ||
                next === '/employer-dashboard'
              ) {
                if (props.accountReady) await props.resume();
                else enterCareer();
                return;
              }
              if (next.startsWith('/') && !next.startsWith('//')) {
                workflow({
                  path: next,
                  title: 'LANSA',
                  demo: service.demo,
                  onReturn: () => go('pass'),
                });
                return;
              }
              throw new Error('This link is unavailable.');
            }
            const result = await reference.request(selected, action, args);
            if (action === 'join' || action === 'design') await reload();
            return result;
          }}
        />
        <View
          style={{
            borderTopWidth: 1,
            borderColor: C.line,
            paddingHorizontal: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            minHeight: 42,
          }}
        >
          <Pressable
            accessibilityRole="button"
            onPress={() => go('events')}
            hitSlop={4}
            style={{ minHeight: 42, justifyContent: 'center' }}
          >
            <Text style={s.badgeText}>My events</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={props.accountReady ? () => void act.run(props.resume) : enterCareer}
            style={{ minHeight: 42, justifyContent: 'center' }}
          >
            <Text style={s.badgeText}>
              {service.demo ? 'Explore LANSA' : 'My LANSA workspace'} ›
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, paddingTop: ins.top, backgroundColor: C.canvas }}
    >
      <View style={s.header}>
        <View style={s.inline}>
          {page !== 'wallet' && page !== 'events' ? (
            <Round name="back" label="Back" onPress={back} />
          ) : (
            <Image source={logo} resizeMode="contain" style={{ width: 94, height: 33 }} />
          )}
          {page !== 'wallet' && page !== 'events' ? (
            <Text style={s.headerTitle}>{pageTitle[page]}</Text>
          ) : null}
        </View>
        <Button
          small
          tone="light"
          label={service.demo ? 'Exit demo' : 'Sign out'}
          onPress={() => void act.run(props.exit)}
        />
      </View>
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[s.content, { paddingBottom: Math.max(24, ins.bottom + 12) }]}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => void reload()} />}
      >
        <Fade key={page}>
          <View style={{ gap: 15 }}>
            <Notice error text={act.error || failure} />
            <Notice text={notice} />
            {page === 'events' ? (
              <>
                <Text style={s.title}>Your events</Text>
                <State loading={loading} error={failure} onRetry={reload} />
                {events?.mine.length ? (
                  <View style={s.group}>
                    {events.mine.map((e) => (
                      <Row
                        key={e.id}
                        icon="events"
                        title={e.title}
                        detail={e.when}
                        onPress={() => open(e)}
                      />
                    ))}
                  </View>
                ) : !loading ? (
                  <Text style={s.body}>
                    Your registrations appear here. An invitation link opens unlisted events.
                  </Text>
                ) : null}
                {events?.open.length ? (
                  <>
                    <Text style={s.h2}>Open events</Text>
                    <View style={s.group}>
                      {events.open.map((e) => (
                        <Row
                          key={e.id}
                          icon="events"
                          title={e.title}
                          detail={e.venue}
                          onPress={() => open(e)}
                        />
                      ))}
                    </View>
                  </>
                ) : null}
                <View style={s.panel}>
                  <Text style={s.h2}>Have an invitation?</Text>
                  <TextInput
                    accessibilityLabel="Event invitation"
                    placeholder="Paste your LANSA event link"
                    autoCapitalize="none"
                    style={s.input}
                    value={invite}
                    onChangeText={setInvite}
                  />
                  <Button
                    label="Open invitation"
                    disabled={!invite.trim()}
                    onPress={() =>
                      void act.run(async () => {
                        const slug = inviteSlug(invite);
                        if (!slug) throw new Error('Use a LANSA event link from your organizer.');
                        open(await service.invite(slug));
                      })
                    }
                  />
                </View>
                {journey}
              </>
            ) : null}
            {page === 'scan' ? (
              <>
                <Text style={s.title}>Who did you meet?</Text>
                <Text style={s.body}>
                  Scan their event contact card, then choose whether to save it.
                </Text>
                {camera && permission?.granted ? (
                  <View style={{ height: 230, borderRadius: 18, overflow: 'hidden' }}>
                    <CameraView
                      style={{ flex: 1 }}
                      facing="back"
                      barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                      onBarcodeScanned={(e) => void scan(e.data, true)}
                    />
                  </View>
                ) : (
                  <Button
                    label="Use camera"
                    icon="discover"
                    tone="light"
                    onPress={() =>
                      void act.run(async () => {
                        const p = permission?.granted ? permission : await request();
                        if (!p.granted)
                          throw new Error(
                            'Camera access is off. Paste the person’s contact link below.',
                          );
                        setCamera(true);
                      })
                    }
                  />
                )}
                {service.demo ? (
                  <Button
                    label="Try a sample contact card"
                    icon="card"
                    onPress={() => void scan(sampleToken, false)}
                  />
                ) : null}
                <Text style={s.badgeText}>Contact link or QR text</Text>
                <TextInput
                  style={s.input}
                  accessibilityLabel="Contact link"
                  autoCapitalize="none"
                  placeholder="Paste a LANSA contact link"
                  value={value}
                  onChangeText={setValue}
                />
                <Button
                  label="Preview contact"
                  tone="light"
                  disabled={!value.trim() || act.busy}
                  onPress={() => void scan(value, false)}
                />
              </>
            ) : null}
            {page === 'person' && picked ? (
              <>
                <View
                  style={[s.panel, { alignItems: 'center', padding: 25, backgroundColor: C.sea }]}
                >
                  <Avatar
                    name={picked.name}
                    local={service.demo ? 'milan' : undefined}
                    remote={picked.photo}
                    size={75}
                  />
                  <Text style={s.title}>{picked.name}</Text>
                  <Text style={s.body}>
                    {[picked.headline, picked.org].filter(Boolean).join(' · ')}
                  </Text>
                  <Tag label={picked.event} color={C.white} />
                </View>
                {picked.email ? (
                  <Text selectable style={s.body}>
                    {picked.email}
                  </Text>
                ) : null}
                {picked.phone ? (
                  <Text selectable style={s.body}>
                    {picked.phone}
                  </Text>
                ) : null}
                {wasSaved || picked.connected ? (
                  <>
                    <Notice text="Saved in People I met." />
                    {journey}
                    <Button label="Keep networking" tone="light" onPress={() => go('wallet')} />
                  </>
                ) : (
                  <Button
                    label="Save connection"
                    icon="connections"
                    busy={act.busy}
                    onPress={() =>
                      void act.run(async () => {
                        if (!picked.token || !selected) return;
                        await service.connect(
                          selected,
                          picked.token,
                          value === 'scan' ? 'scan' : 'link',
                        );
                        setWasSaved(true);
                        await reload();
                        tap(true);
                      })
                    }
                  />
                )}
              </>
            ) : null}
            {page === 'contacts' ? (
              <>
                <Text style={s.title}>People I met</Text>
                {selectedContacts.length ? (
                  <View style={s.group}>
                    {selectedContacts.map((p, i) => (
                      <Row
                        key={p.token || String(i)}
                        title={p.name}
                        detail={[p.headline, p.org].filter(Boolean).join(' · ')}
                        avatar={
                          <Avatar
                            name={p.name}
                            remote={p.photo}
                            local={service.demo ? 'milan' : undefined}
                          />
                        }
                        onPress={() => {
                          setPicked(p);
                          setWasSaved(true);
                          setFromScan(false);
                          go('person');
                        }}
                      />
                    ))}
                  </View>
                ) : (
                  <State empty="Save a contact card to remember someone you meet." />
                )}
                {journey}
              </>
            ) : null}
            {page === 'continue' ? (
              <>
                <Text style={s.over}>Your next step</Text>
                <Text style={s.title}>What brings you to LANSA?</Text>
                <Text style={s.body}>Your event pass and saved contacts stay with you.</Text>
                {!career || !service.demo ? (
                  <View style={s.group}>
                    <Row
                      icon="profile"
                      title="Build my seeker profile"
                      detail="Show my skills and find opportunities"
                      onPress={() => {
                        setCareer('seeker');
                        setDetail('');
                        setHandedOff(false);
                      }}
                    />
                    <Row
                      icon="company"
                      tint={C.sea}
                      title="Set up my hiring workspace"
                      detail="Represent my company and meet talent"
                      onPress={() => {
                        setCareer('employer');
                        setDetail('');
                        setHandedOff(false);
                      }}
                    />
                  </View>
                ) : null}
                {career ? (
                  <View style={s.panel}>
                    <Text style={s.h2}>
                      {career === 'seeker' ? 'Your professional profile' : 'Your company workspace'}
                    </Text>
                    {service.demo ? (
                      <>
                        <Text style={s.body}>
                          {career === 'seeker'
                            ? 'What would you like people to know you for?'
                            : 'Which company are you representing?'}
                        </Text>
                        <TextInput
                          style={s.input}
                          placeholder={
                            career === 'seeker' ? 'e.g. Hospitality student' : 'e.g. Kaya House'
                          }
                          accessibilityLabel={
                            career === 'seeker' ? 'Professional title' : 'Company name'
                          }
                          value={detail}
                          onChangeText={setDetail}
                        />
                      </>
                    ) : (
                      <Text style={s.body}>
                        Continue with {props.email || 'your event email'} if LANSA asks you to sign
                        in. Your existing account determines your workspace.
                      </Text>
                    )}
                    <Button
                      label={service.demo ? 'Open my workspace' : 'Continue with my LANSA account'}
                      busy={act.busy}
                      disabled={service.demo && !detail.trim()}
                      onPress={() =>
                        void act.run(async () => {
                          const result = await props.continueAs(
                            career,
                            me || 'Kiara Martis',
                            detail.trim(),
                          );
                          setHandedOff(result === 'onboarding');
                        })
                      }
                    />
                    {handedOff ? (
                      <Button
                        label="I’ve completed setup"
                        tone="light"
                        onPress={() => void act.run(props.resume)}
                      />
                    ) : null}
                  </View>
                ) : null}
                <Button
                  tone="plain"
                  label="Back to the event"
                  onPress={() => go(selected ? 'wallet' : 'events')}
                />
              </>
            ) : null}
          </View>
        </Fade>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

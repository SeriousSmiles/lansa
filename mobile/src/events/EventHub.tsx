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
  Share,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import QRCode from 'react-native-qrcode-svg';
import { validateAnswers } from '../../../src/lib/events/eventModel';
import { buildVCard, classifyScan } from './codes';
import {
  inviteSlug,
  sampleEvent,
  sampleToken,
  type Answers,
  type Campaign,
  type Contact,
  type EventCard,
  type Events,
  type EventQuestion,
  type GuestRole,
  type Ticket,
} from './store';
import {
  Avatar,
  Button,
  C,
  Fade,
  fonts,
  logo,
  Notice,
  Round,
  Row,
  s,
  State,
  Tag,
  web,
} from '../ui';
import { tap, useAction, reason } from '../session';
import { Icon } from '../Icon';
import { evening } from './Intro';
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
  exit: () => Promise<void>;
  continueAs: (role: Role, displayName: string, detail: string) => Promise<'opened' | 'onboarding'>;
  resume: () => Promise<void>;
};
function Fields({
  question,
  answers,
  change,
}: {
  question: EventQuestion;
  answers: Answers;
  change: (v: Answers) => void;
}) {
  const v = answers[question.id],
    put = (value: string | string[] | boolean) => change({ ...answers, [question.id]: value });
  return (
    <View style={{ gap: 7 }}>
      <Text style={s.badgeText}>
        {question.label}
        {question.required ? ' *' : ''}
      </Text>
      {question.type === 'short_text' || question.type === 'long_text' ? (
        <TextInput
          accessibilityLabel={question.label}
          style={s.input}
          value={typeof v === 'string' ? v : ''}
          onChangeText={put}
          multiline={question.type === 'long_text'}
          maxLength={question.type === 'short_text' ? 200 : 1000}
        />
      ) : (
        <View style={s.tags}>
          {(question.type === 'yes_no' ? ['Yes', 'No'] : question.options || []).map((option) => {
            const chosen =
              question.type === 'yes_no'
                ? v === (option === 'Yes')
                : Array.isArray(v)
                  ? v.includes(option)
                  : v === option;
            return (
              <Button
                key={option}
                small
                tone={chosen ? 'primary' : 'light'}
                label={option}
                onPress={() =>
                  question.type === 'yes_no'
                    ? put(option === 'Yes')
                    : question.type === 'multi_choice'
                      ? put(
                          Array.isArray(v)
                            ? v.includes(option)
                              ? v.filter((item) => item !== option)
                              : [...v, option]
                            : [option],
                        )
                      : put(option)
                }
              />
            );
          })}
        </View>
      )}
    </View>
  );
}
export function EventHub(props: Props) {
  const { service, rememberEvent } = props,
    ins = useSafeAreaInsets(),
    act = useAction();
  const [active, setActive] = useState<Campaign | null>(
      props.initialEvent ?? (service.demo ? sampleEvent : null),
    ),
    [page, setPage] = useState<Page>(active ? 'wallet' : 'events');
  const [events, setEvents] = useState<{ mine: Campaign[]; open: Campaign[] }>(),
    [ticket, setTicket] = useState<Ticket | null>(null),
    [card, setCard] = useState<EventCard | null>(null),
    [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true),
    [failure, setFailure] = useState(''),
    [notice, setNotice] = useState(''),
    [invite, setInvite] = useState('');
  const [first, setFirst] = useState(service.demo ? 'Kiara' : ''),
    [last, setLast] = useState(service.demo ? 'Martis' : ''),
    [org, setOrg] = useState(''),
    [role, setRole] = useState<GuestRole>('student'),
    [answers, setAnswers] = useState<Answers>({});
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
          if (!active && list.value.mine.length === 1) {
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
        if (t) {
          const c = await service.card(t);
          if (n !== seq.current) return;
          setCard(c);
        } else setCard(null);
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
    setCard(null);
    setLoading(true);
    setActive(e);
    setAnswers({});
    setPicked(null);
    setWasSaved(false);
    setHandedOff(false);
    go('wallet');
    if (active?.id === e.id) void reload();
  }
  const back = () => {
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
  const q = selected
    ? role === 'student'
      ? selected.studentQuestions
      : selected.companyQuestions
    : [];
  const selectedContacts = contacts.filter((c) => !selected || c.slug === selected.slug);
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
            {page === 'wallet' && selected ? (
              <>
                <View
                  style={{
                    height: 224,
                    justifyContent: 'flex-end',
                    padding: 19,
                    borderRadius: 25,
                    overflow: 'hidden',
                    backgroundColor: C.ink,
                  }}
                >
                  {selected.sample || selected.photo ? (
                    <Image
                      source={selected.sample ? evening : { uri: selected.photo! }}
                      style={s.fill}
                    />
                  ) : null}
                  <LinearGradient colors={['#10183B12', '#10183BD9']} style={s.fill} />
                  <Text style={[s.over, { color: '#FFD9AB' }]}>
                    {service.demo ? 'Event rehearsal' : 'Your event'}
                  </Text>
                  <Text style={[s.heroTitle, { fontSize: 38 }]}>{selected.title}</Text>
                  <Text style={s.heroDetail}>{selected.venue}</Text>
                </View>
                <View style={s.inline}>
                  <Icon name="events" />
                  <Text style={s.caption}>{selected.when}</Text>
                </View>
                <State loading={loading} error={failure} onRetry={reload} />
                {!loading && !failure && !ticket ? (
                  <>
                    <Text style={s.h2}>Meet people at the event.</Text>
                    <Text style={s.body}>
                      Get your pass, then share a contact card with the people you want to remember.
                    </Text>
                    <Button
                      label={
                        selected.open
                          ? service.demo
                            ? 'Get my demo pass'
                            : 'Get my pass'
                          : 'Registration is closed'
                      }
                      disabled={!selected.open}
                      icon="apply"
                      onPress={() => go('join')}
                    />
                  </>
                ) : null}
                {ticket ? (
                  <>
                    <Text style={s.h2}>Your event tools</Text>
                    <View style={s.group}>
                      <Row
                        title="Show my admission pass"
                        detail={ticket.checked ? 'Checked in' : 'Show at the door'}
                        icon="events"
                        onPress={() => go('pass')}
                      />
                      <Row
                        title="My contact card"
                        detail={card?.shared ? 'Ready to share' : 'Choose when to share'}
                        icon="card"
                        tint={C.sky}
                        onPress={() => go('card')}
                      />
                    </View>
                    <Button
                      label="Scan a contact card"
                      icon="connections"
                      onPress={() => {
                        setValue('');
                        go('scan');
                      }}
                    />
                    <View style={s.group}>
                      <Row
                        icon="connections"
                        tint={C.sea}
                        title="People I met"
                        detail={selectedContacts.length + ' saved'}
                        onPress={() => go('contacts')}
                      />
                    </View>
                    {journey}
                  </>
                ) : null}
                {!service.demo ? (
                  <Button tone="plain" label="All my events" onPress={() => go('events')} />
                ) : null}
              </>
            ) : null}
            {page === 'join' && selected ? (
              <>
                <Text style={s.over}>{selected.title}</Text>
                <Text style={s.title}>Get your pass.</Text>
                <Text style={s.body}>
                  {service.demo
                    ? 'The sample names below are ready for your rehearsal.'
                    : 'Register with your signed-in LANSA account.'}
                </Text>
                <Text style={s.badgeText}>First name</Text>
                <TextInput
                  style={s.input}
                  accessibilityLabel="First name"
                  value={first}
                  onChangeText={setFirst}
                />
                <Text style={s.badgeText}>Last name</Text>
                <TextInput
                  style={s.input}
                  accessibilityLabel="Last name"
                  value={last}
                  onChangeText={setLast}
                />
                <Text style={s.badgeText}>I’m attending as</Text>
                <View style={s.tags}>
                  {(['student', 'company'] as const).map((v, i) => (
                    <Button
                      key={v}
                      small
                      label={selected.labels[i]}
                      tone={role === v ? 'primary' : 'light'}
                      onPress={() => {
                        setRole(v);
                        setAnswers({});
                      }}
                    />
                  ))}
                </View>
                {role === 'company' ? (
                  <TextInput
                    style={s.input}
                    accessibilityLabel="Organization name"
                    placeholder="Organization name"
                    value={org}
                    onChangeText={setOrg}
                  />
                ) : null}
                {q.map((question) => (
                  <Fields
                    key={question.id}
                    question={question}
                    answers={answers}
                    change={setAnswers}
                  />
                ))}
                <Button
                  label="Create my pass"
                  icon="events"
                  busy={act.busy}
                  disabled={!first.trim() || !last.trim() || (role === 'company' && !org.trim())}
                  onPress={() =>
                    void act.run(async () => {
                      const issue = validateAnswers(q, answers);
                      if (issue) throw new Error(issue);
                      await service.join(selected, {
                        first: first.trim(),
                        last: last.trim(),
                        org: org.trim(),
                        role,
                        answers,
                      });
                      await reload();
                      go('wallet');
                      setNotice('Your pass is ready.');
                      tap(true);
                    })
                  }
                />
              </>
            ) : null}
            {page === 'pass' && ticket && selected ? (
              <>
                <View style={[s.panel, { backgroundColor: C.ink, padding: 20 }]}>
                  <Text style={[s.over, { color: '#FFD7A2' }]}>
                    {service.demo ? 'Sample admission pass' : 'Admission pass'}
                  </Text>
                  <Text style={[s.heroTitle, { fontSize: 34 }]}>{selected.title}</Text>
                  <Text style={s.heroDetail}>{selected.when}</Text>
                  <View
                    style={{
                      backgroundColor: C.white,
                      padding: 18,
                      borderRadius: 14,
                      alignSelf: 'center',
                      marginVertical: 12,
                    }}
                  >
                    <QRCode value={ticket.code} size={182} color={C.ink} />
                  </View>
                  <Text style={[s.h2, { color: C.white }]}>{me}</Text>
                  <Text style={s.heroDetail}>
                    {service.demo
                      ? 'Rehearsal only'
                      : ticket.checked
                        ? 'Checked in'
                        : 'Show this code at the entrance'}
                  </Text>
                </View>
                <Button
                  label="Open my contact card"
                  tone="light"
                  icon="card"
                  onPress={() => go('card')}
                />
              </>
            ) : null}
            {page === 'card' && ticket && selected ? (
              <>
                <View
                  style={[s.panel, { alignItems: 'center', padding: 22, backgroundColor: C.peach }]}
                >
                  <Avatar name={me} size={68} />
                  <Text style={s.h2}>{me}</Text>
                  <Text style={s.caption}>{card?.headline || selected.title}</Text>
                  {card?.shared ? (
                    <View style={{ padding: 13, backgroundColor: C.white, borderRadius: 14 }}>
                      <QRCode
                        value={buildVCard({
                          first: ticket.first,
                          last: ticket.last,
                          title: card.headline,
                          org: card.org ? ticket.org : null,
                          email: card.email,
                          phone: card.phone,
                          token: card.token,
                          eventTitle: selected.title,
                        })}
                        size={185}
                        color={C.ink}
                      />
                    </View>
                  ) : (
                    <Tag label="Private" color={C.white} />
                  )}
                </View>
                <Text style={s.body}>
                  {card?.shared
                    ? 'Show this QR to someone you meet. They choose whether to save your contact.'
                    : 'Turn on your contact card when you are ready to meet someone.'}{' '}
                  {service.demo
                    ? ''
                    : 'Your card sharing settings apply across your registered events.'}
                </Text>
                <Button
                  label={card?.shared ? 'Make my card private' : 'Enable my contact card'}
                  tone={card?.shared ? 'light' : 'primary'}
                  busy={act.busy}
                  onPress={() =>
                    void act.run(async () => {
                      await service.sharing(selected, ticket, !card?.shared);
                      await reload();
                    })
                  }
                />
                {!service.demo && card?.shared ? (
                  <Button
                    label="Share contact link"
                    icon="share"
                    tone="light"
                    onPress={() =>
                      void Share.share({ message: 'https://lansa.online/c/' + card.token }).catch(
                        () => {},
                      )
                    }
                  />
                ) : null}
                <Button
                  label="Scan a contact card"
                  icon="connections"
                  onPress={() => {
                    setValue('');
                    go('scan');
                  }}
                />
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

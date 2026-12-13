import { Gate } from './src/Gate';
import { BrandLoader } from './src/BrandLoader';
import { WorkflowProvider, useWorkflow } from './src/workflows/Workflow';
import { SeekerDashboard, EmployerDashboard } from './src/WorkspaceHome';
import {
  FeedScreen,
  ActivityScreen,
  EditProfile,
  ManageVacancy,
  HiringMetrics,
} from './src/Studio';
import { presentationOnly } from './src/presentation';
import { EventHub } from './src/events/EventHub';
import { liveEvents } from './src/events/liveEvents';
import { rehearsalEvents, type Campaign, type Events } from './src/events/store';
import { returningLive, rememberLive } from './src/events/launch';
import { NeedsOnboarding } from './src/live';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StatusBar, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { createRehearsal } from './src/demo';
import { client } from './src/client';
import { liveRepository, loadAccount } from './src/live';
import { type Organization, type Repository, type Role } from './src/model';
import { Icon, type LansaIconName } from './src/Icon';
import { AccountScreen, MenuScreen } from './src/Menu';
import { CandidateScreen, CompanyScreen, EmployerJobs, ApplicantsScreen } from './src/Employer';
import {
  ProfileScreen,
  JobsScreen,
  VacancyScreen,
  SavedScreen,
  PublicPersonScreen,
  CardScreen,
} from './src/Seeker';
import { InboxScreen, ConversationScreen } from './src/Inbox';
import { C, Fade, fonts } from './src/ui';
import { tap, useMotion, useNav, useWorkspace, WorkspaceContext, type Routes } from './src/session';

const Stack = createNativeStackNavigator<Routes>();
const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: C.canvas,
    card: C.canvas,
    text: C.dark,
    primary: C.ink,
  },
};
const seekerTabs = [
  ['home', 'Home', 'home'],
  ['jobs', 'Jobs', 'jobs'],
  ['menu', 'More', 'grid'],
  ['inbox', 'Inbox', 'inbox'],
  ['profile', 'Profile', 'profile'],
] as const;
const employerTabs = [
  ['discover', 'Discover', 'discover'],
  ['jobs', 'Jobs', 'jobs'],
  ['inbox', 'Inbox', 'inbox'],
  ['home', 'Home', 'home'],
  ['company', 'Company', 'company'],
] as const;
const webShell = Platform.OS === 'web';
function Tabs() {
  const { repo } = useWorkspace(),
    nav = useNav(),
    insets = useSafeAreaInsets(),
    seeker = repo.account.role === 'seeker';
  const [tab, setTab] = useState('home');
  const select = (next: string) => {
    tap();
    if (next === 'menu') {
      nav.navigate('Menu');
      return;
    }
    setTab(next);
  };
  const body =
    tab === 'inbox' ? (
      <InboxScreen />
    ) : seeker ? (
      tab === 'jobs' ? (
        <JobsScreen />
      ) : tab === 'profile' ? (
        <ProfileScreen />
      ) : (
        <SeekerDashboard />
      )
    ) : tab === 'jobs' ? (
      <EmployerJobs />
    ) : tab === 'discover' ? (
      <CandidateScreen />
    ) : tab === 'company' ? (
      <CompanyScreen />
    ) : (
      <EmployerDashboard goJobs={() => select('jobs')} goDiscover={() => select('discover')} />
    );
  return (
    <View style={{ flex: 1, backgroundColor: C.canvas }}>
      <Fade key={tab}>{body}</Fade>
      <View
        style={{
          flexDirection: 'row',
          paddingTop: 5,
          paddingBottom: Math.max(insets.bottom, 6),
          backgroundColor: C.white,
          borderTopWidth: 1,
          borderColor: C.line,
        }}
      >
        {(seeker ? seekerTabs : employerTabs).map(([id, label, icon]) => {
          const chosen = tab === id,
            center = id === 'menu';
          return (
            <Pressable
              key={id}
              accessibilityRole={center ? 'button' : 'tab'}
              accessibilityLabel={label}
              accessibilityState={{ selected: chosen }}
              onPress={() => select(id)}
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 51,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 3,
                opacity: pressed ? 0.67 : 1,
              })}
            >
              <View
                style={{
                  width: center ? 40 : 38,
                  height: center ? 36 : 26,
                  borderRadius: 18,
                  marginTop: center ? -6 : 0,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: center ? C.ink : chosen ? C.peach : 'transparent',
                }}
              >
                <Icon
                  name={icon as LansaIconName}
                  size={center ? 22 : 20}
                  color={center ? C.white : chosen ? C.ink : C.muted}
                />
              </View>
              <Text
                style={{
                  fontFamily: chosen ? fonts.strong : fonts.body,
                  fontSize: 11,
                  color: chosen ? C.ink : C.muted,
                }}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
function Application() {
  const workflow = useWorkflow();
  const [landing, setLanding] = useState<'events' | 'contacts'>();
  const [accountReady, setReady] = useState(false);
  const [accountRole, setAccountRole] = useState<Role>();
  const [repo, setRepo] = useState<Repository | null>(null),
    [revision, bump] = useState(0),
    [epoch, setEpoch] = useState(0);
  const [eventSession, setEventSession] = useState<{
    service: Events;
    uid?: string;
    email?: string;
    confirmedAt?: string;
  } | null>(null);
  const [restoring, setRestoring] = useState(true);
  const lastEvent = useRef<Campaign | null>(null);
  const rememberEvent = useCallback((event: Campaign) => {
    lastEvent.current = event;
  }, []);
  const startLive = useCallback((uid: string, email: string, confirmedAt?: string) => {
    setReady(false);
    setLanding(undefined);
    lastEvent.current = null;
    void rememberLive(true);
    setRepo(null);
    setEventSession({ service: liveEvents(uid), uid, email, confirmedAt });
  }, []);
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        if (!presentationOnly && (await returningLive())) {
          const { data } = await client().auth.getSession();
          if (active && data.session)
            startLive(
              data.session.user.id,
              data.session.user.email || '',
              data.session.user.email_confirmed_at,
            );
        }
      } catch {
        /* The welcome screen can retry sign-in. */
      } finally {
        if (active) setRestoring(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [startLive]);
  useEffect(() => {
    if (!eventSession?.uid) return;
    const id = eventSession.uid;
    const { data } = client().auth.onAuthStateChange((_e, session) => {
      if (!session || session.user.id !== id) {
        setRepo(null);
        setEventSession(null);
        void rememberLive(false);
      }
    });
    return () => data.subscription.unsubscribe();
  }, [eventSession]);
  useEffect(() => {
    const uid = eventSession?.uid;
    if (!uid) return;
    let current = true;
    void loadAccount(uid)
      .then((a) => {
        if (current) {
          setAccountRole(a.role);
          setReady(true);
        }
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [eventSession?.uid]);
  const rehearsal = useRef(createRehearsal()),
    motion = useMotion();
  const invalidate = useCallback(() => bump((v) => v + 1), []);
  const enter = useCallback((value: Repository) => {
    setEpoch((v) => v + 1);
    setRepo(value);
    setAccountRole(value.account.role);
    setReady(true);
    bump(0);
  }, []);
  const lastDemoRole = useRef<Role>('seeker');
  const demo = (role: Role = 'seeker') => {
    lastDemoRole.current = role;
    enter(rehearsal.current.repository(role));
  };
  const restart = () => {
    lastEvent.current = null;
    const ev = rehearsalEvents();
    rehearsal.current = createRehearsal(async () => ({
      connections: (await ev.contacts()).length,
      eventsAttended: 0,
    }));
    setLanding(undefined);
    setReady(false);
    setRepo(null);
    setEventSession({ service: ev });
  };
  const leave = async () => {
    if (eventSession?.uid) {
      const { error } = await client().auth.signOut({ scope: 'local' });
      if (error) throw error;
    }
    setLanding(undefined);
    setReady(false);
    await rememberLive(false);
    setRepo(null);
    setEventSession(null);
  };
  useEffect(() => {
    if (!repo || repo.isDemo) return;
    const db = client(),
      uid = repo.account.person.id;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (alive) invalidate();
      }, 160);
    };
    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((_event, session) => {
      if (alive && (!session || session.user.id !== uid)) setRepo(null);
    });
    let channel = db
      .channel('mobile-workspace-' + uid + '-' + epoch)
      .on(
        'postgres_changes',
        { schema: 'public', table: 'swipes', event: '*', filter: 'swiper_user_id=eq.' + uid },
        refresh,
      );
    if (repo.account.role === 'seeker')
      channel = channel.on(
        'postgres_changes',
        {
          schema: 'public',
          table: 'job_applications_v2',
          event: '*',
          filter: 'applicant_user_id=eq.' + uid,
        },
        refresh,
      );
    if (repo.account.org)
      channel = channel.on(
        'postgres_changes',
        {
          schema: 'public',
          table: 'job_listings_v2',
          event: '*',
          filter: 'organization_id=eq.' + repo.account.org.id,
        },
        refresh,
      );
    channel.subscribe();
    return () => {
      alive = false;
      clearTimeout(timer);
      subscription.unsubscribe();
      void db.removeChannel(channel);
    };
  }, [repo, epoch, invalidate]);
  if (restoring)
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <BrandLoader />
      </View>
    );
  if (!repo && eventSession) {
    const uid = eventSession.uid;
    return (
      <EventHub
        service={eventSession.service}
        initialEvent={lastEvent.current}
        rememberEvent={rememberEvent}
        email={eventSession.email}
        uid={uid}
        confirmedAt={eventSession.confirmedAt}
        initialPage={landing}
        accountReady={accountReady}
        accountRole={accountRole}
        exit={leave}
        continueAs={async (role, displayName, detail) => {
          if (!uid) {
            rehearsal.current.complete(role, displayName, detail);
            demo(role);
            return 'opened';
          }
          try {
            enter(liveRepository(await loadAccount(uid)));
            return 'opened';
          } catch (error) {
            if (!(error instanceof NeedsOnboarding)) throw error;
            workflow({
              path: '/onboarding',
              title: 'Complete your LANSA account',
              onReturn: () => {
                void loadAccount(uid)
                  .then((ac) => enter(liveRepository(ac)))
                  .catch(() => {});
              },
            });
            return 'onboarding';
          }
        }}
        resume={async () => {
          if (uid) enter(liveRepository(await loadAccount(uid)));
          else demo(lastDemoRole.current);
        }}
      />
    );
  }
  if (!repo) return <Gate demo={restart} enter={startLive} />;
  return (
    <WorkspaceContext.Provider
      value={{
        repo,
        revision,
        invalidate,
        returnEvent: (page) => {
          setLanding(page);
          setRepo(null);
        },
        switchRole: () => {
          if (repo.isDemo) demo(repo.account.role === 'seeker' ? 'employer' : 'seeker');
        },
        restart,
        leave,
        changeOrg: (org: Organization) => {
          if (!repo.isDemo && repo.account.memberships.some((m) => m.id === org.id))
            enter(liveRepository({ ...repo.account, org }));
        },
      }}
    >
      <NavigationContainer key={epoch} theme={navTheme}>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            animation: motion ? 'default' : 'none',
            contentStyle: { backgroundColor: C.canvas },
          }}
        >
          <Stack.Screen name="Workspace" component={Tabs} />
          <Stack.Screen name="Vacancy" component={VacancyScreen} />
          <Stack.Screen name="Feed" component={FeedScreen} />
          <Stack.Screen name="Activity" component={ActivityScreen} />
          <Stack.Screen name="OwnProfile" component={ProfileScreen} />
          <Stack.Screen name="EditProfile" component={EditProfile} />
          <Stack.Screen name="JobList" component={JobsScreen} />
          <Stack.Screen name="HiringJobs" component={EmployerJobs} />
          <Stack.Screen name="Messages" component={InboxScreen} />
          <Stack.Screen name="ManageVacancy" component={ManageVacancy} />
          <Stack.Screen name="HiringMetrics" component={HiringMetrics} />
          <Stack.Screen name="Saved" component={SavedScreen} />
          <Stack.Screen name="Person" component={PublicPersonScreen} />
          <Stack.Screen name="Applicants" component={ApplicantsScreen} />
          <Stack.Screen name="Conversation" component={ConversationScreen} />
          <Stack.Screen name="Card" component={CardScreen} />
          <Stack.Group
            screenOptions={{
              presentation: 'modal',
              animation: motion ? 'slide_from_bottom' : 'none',
            }}
          >
            <Stack.Screen name="Menu" component={MenuScreen} />
            <Stack.Screen name="Account" component={AccountScreen} />
          </Stack.Group>
        </Stack.Navigator>
      </NavigationContainer>
    </WorkspaceContext.Provider>
  );
}
export default function App() {
  const [loaded, error] = useFonts({
    Urbanist700: require('./assets/urbanist-700.ttf'),
    Urbanist800: require('./assets/urbanist-800.ttf'),
    Public400: require('./assets/public-sans-400.ttf'),
    Public600: require('./assets/public-sans-600.ttf'),
  });
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: webShell ? '#EDE9E5' : C.canvas }}>
      <SafeAreaProvider>
        <StatusBar barStyle="dark-content" />
        <View
          style={{
            flex: 1,
            width: '100%',
            maxWidth: webShell ? 520 : undefined,
            alignSelf: 'center',
            backgroundColor: C.canvas,
          }}
        >
          {loaded || error ? (
            <WorkflowProvider>
              <Application />
            </WorkflowProvider>
          ) : (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <BrandLoader />
            </View>
          )}
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

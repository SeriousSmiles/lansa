import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import {
  buildJourney,
  greetingFor,
  nextStepFor,
} from '../../src/components/dashboard/portal/seekerHomeModel';
import { ROLE_PERMISSIONS, type OrgRole } from '../../src/types/organization';
import { Avatar, Button, C, fonts, Round, Row, s, Screen, State } from './ui';
import { Icon, type LansaIconName } from './Icon';
import { useNav, useResource, useWorkspace } from './session';
import { useWorkflow } from './workflows/Workflow';
import type { Progress } from './product';
import { BrandLoader } from './BrandLoader';

const none: Progress = {
  stats: { applications: null, saved: null, connections: null, eventsAttended: null },
  score: null,
  certified: null,
};
const paper = {
  backgroundColor: '#fff',
  borderColor: C.line,
  borderWidth: 1,
  borderRadius: 20,
  padding: 15,
  gap: 6,
} as const;
const labelStyle = {
  fontFamily: fonts.strong,
  color: C.muted,
  fontSize: 12,
  letterSpacing: 1.15,
  textTransform: 'uppercase',
} as const;
export const permitted = (
  role: string | undefined,
  p: 'create_jobs' | 'edit_jobs' | 'view_analytics',
) => !!role && ROLE_PERMISSIONS[role as OrgRole]?.includes(p);
function Label({ children }: { children: string }) {
  return <Text style={labelStyle}>{children}</Text>;
}
function Metric({
  label,
  value,
  icon,
  tint,
  onPress,
}: {
  label: string;
  value: number | null | undefined;
  icon: LansaIconName;
  tint: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[paper, { width: '48%', flexGrow: 1 }]}
    >
      <View
        style={{
          width: 33,
          height: 33,
          borderRadius: 11,
          backgroundColor: tint,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={icon} size={19} />
      </View>
      <Text style={[s.h2, { fontSize: 29 }]}>{value ?? '–'}</Text>
      <Text style={s.caption}>{label}</Text>
    </Pressable>
  );
}
export function useDestination() {
  const { repo, returnEvent, invalidate } = useWorkspace(),
    nav = useNav(),
    open = useWorkflow();
  return (path: string, title: string) => {
    if (path === '/events') return returnEvent('events');
    if (path.startsWith('/connections')) return returnEvent('contacts');
    if (path === '/profile') return nav.navigate('OwnProfile');
    if (path === '/jobs') return nav.navigate('JobList');
    if (path.startsWith('/jobs?')) return nav.navigate('Saved');
    if (path.startsWith('/feed'))
      return nav.navigate('Feed', { compose: path.includes('compose=1') });
    if (path === '/notifications') return nav.navigate('Activity');
    if (path === '/card' || path.includes('share-qr')) return nav.navigate('Card');
    if (path === '/employer-dashboard?tab=jobs' && repo.isDemo) return nav.navigate('HiringJobs');
    open({ path, title, demo: repo.isDemo, onReturn: invalidate });
  };
}
const discover = [
  {
    title: 'Explore jobs',
    desc: 'Swipe through open roles',
    path: '/jobs',
    bg: '#FFF0D6',
    img: require('../assets/illustrations/jobs.webp'),
  },
  {
    title: 'Events near you',
    desc: 'Meet companies in person',
    path: '/events',
    bg: '#DEEFE3',
    img: require('../assets/illustrations/welcome.webp'),
  },
  {
    title: 'Get certified',
    desc: 'Free for a limited time',
    path: '/certification',
    bg: '#FFE3DD',
    img: require('../assets/illustrations/learning.webp'),
  },
  {
    title: 'Share an update',
    desc: 'Show what you’re working on',
    path: '/feed?compose=1',
    bg: '#E4EAFE',
    img: require('../assets/illustrations/feed.webp'),
  },
];
export function SeekerDashboard() {
  const { repo, returnEvent } = useWorkspace(),
    nav = useNav(),
    go = useDestination();
  const r = useResource((x) => x.product.progress()),
    stories = useResource((x) => x.product.stories('all')),
    activity = useResource((x) => x.product.activity()),
    p = useResource((x) => x.product.profile());
  const data = r.data || none,
    journey = buildJourney(data),
    next = nextStepFor(data),
    first = (p.data || repo.account.person).name.split(' ')[0];
  const stats = data.stats;
  return (
    <Screen hideHeader refresh={r.reload}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View>
          <Text style={s.caption}>{greetingFor(data.score, journey.done)}</Text>
          <Text style={[s.title, { fontSize: 39, lineHeight: 43 }]}>Hi, {first}</Text>
        </View>
        <View style={s.inline}>
          <Round name="bell" label="Notifications" onPress={() => nav.navigate('Activity')} />
          <Round name="grid" label="Everything in LANSA" onPress={() => nav.navigate('Menu')} />
        </View>
      </View>
      <LinearGradient
        colors={['#5B416F', '#232777', '#173F68']}
        start={{ x: 1, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={{ padding: 19, gap: 10, borderRadius: 26 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 64, height: 64, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={64} height={64} viewBox="0 0 64 64" style={{ position: 'absolute' }}>
              <Circle cx={32} cy={32} r={27} fill="none" stroke="#FFFFFF44" strokeWidth={5} />
              <Circle
                cx={32}
                cy={32}
                r={27}
                fill="none"
                stroke="#FFB154"
                strokeWidth={5}
                strokeLinecap="round"
                strokeDasharray={170}
                strokeDashoffset={170 * (1 - journey.percent / 100)}
                rotation="-90"
                origin="32,32"
              />
            </Svg>
            <Text style={[s.badgeText, { color: C.white, fontSize: 16 }]}>
              {journey.done}/{journey.steps.length}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[labelStyle, { color: '#F6D2C0' }]}>Your next step</Text>
            <Text style={[s.h2, { color: C.white }]}>
              {r.loading ? 'Getting your progress' : next.title}
            </Text>
          </View>
        </View>
        {r.loading ? (
          <BrandLoader />
        ) : (
          <>
            <Text style={[s.body, { color: '#F0EBFF' }]}>{next.description}</Text>
            <Button
              tone="light"
              small
              label={next.action}
              icon="chevron"
              onPress={() => go(next.route, next.title)}
            />
          </>
        )}
      </LinearGradient>
      <State error={r.error} onRetry={r.reload} />
      <View style={s.group}>
        <Row
          icon="events"
          tint={C.peach}
          title="My event pass & connections"
          onPress={() => returnEvent()}
        />
      </View>
      <Label>Your numbers</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}>
        <Metric
          icon="apply"
          tint={C.sky}
          label="Applications"
          value={stats.applications}
          onPress={() => nav.navigate('Saved')}
        />
        <Metric
          icon="saved"
          tint="#FFEBCA"
          label="Saved jobs"
          value={stats.saved}
          onPress={() => nav.navigate('Saved')}
        />
        <Metric
          icon="connections"
          tint={C.peach}
          label="Connections"
          value={stats.connections}
          onPress={() => returnEvent('contacts')}
        />
        <Metric
          icon="events"
          tint={C.sea}
          label="Events attended"
          value={stats.eventsAttended}
          onPress={() => returnEvent('events')}
        />
      </View>
      <Label>Career journey</Label>
      <View style={paper}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={s.badgeText}>
            {journey.done} of {journey.steps.length} milestones
          </Text>
          <Text style={s.badgeText}>{journey.percent}%</Text>
        </View>
        <View style={{ height: 6, backgroundColor: C.soft, borderRadius: 4, marginVertical: 5 }}>
          <View
            style={{
              width: `${journey.percent}%`,
              height: 6,
              backgroundColor: C.lagoon,
              borderRadius: 4,
            }}
          />
        </View>
        {journey.steps.map((step) => (
          <Row
            key={step.id}
            icon={step.done ? 'check' : 'chevron'}
            tint={step.done ? C.sea : C.soft}
            title={step.label}
            onPress={() => go(step.route, step.label)}
          />
        ))}
      </View>
      <Label>Explore</Label>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 10 }}
      >
        {discover.map((item) => (
          <Pressable
            key={item.title}
            accessibilityRole="button"
            onPress={() => go(item.path, item.title)}
            style={{ backgroundColor: item.bg, width: 156, padding: 12, borderRadius: 19, gap: 3 }}
          >
            <Image source={item.img} style={{ width: 132, height: 86 }} resizeMode="contain" />
            <Text style={[s.h2, { fontSize: 17 }]}>{item.title}</Text>
            <Text style={s.caption}>{item.desc}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <Label>From your network</Label>
      <View style={s.group}>
        {stories.data?.slice(0, 2).map((t) => (
          <Row
            key={t.id}
            avatar={<Avatar name={t.author} remote={t.portrait} />}
            title={t.title || t.author}
            detail={t.body}
            onPress={() => go('/feed', 'Feed')}
          />
        ))}
        <Row title="Open feed" icon="feed" onPress={() => go('/feed', 'Feed')} />
      </View>
      <Label>Recent activity</Label>
      <View style={s.group}>
        <Row
          icon="bell"
          title={activity.data?.[0]?.title || 'View activity'}
          detail={activity.data?.[0]?.detail}
          onPress={() => nav.navigate('Activity')}
        />
      </View>
    </Screen>
  );
}
export function useVacancyAction() {
  const { repo, invalidate } = useWorkspace(),
    nav = useNav(),
    open = useWorkflow();
  return (job?: import('./model').Job) => {
    if (repo.isDemo) nav.navigate('ManageVacancy', { job });
    else
      open({
        path: '/employer-dashboard?tab=jobs',
        title: job ? 'Manage vacancies' : 'Post a job',
        postJob: !job,
        onReturn: invalidate,
      });
  };
}
export function EmployerDashboard({
  goJobs,
  goDiscover,
}: {
  goJobs: () => void;
  goDiscover: () => void;
}) {
  const manage = useVacancyAction();
  const { repo } = useWorkspace(),
    nav = useNav(),
    go = useDestination();
  const r = useResource((x) => x.product.hiring()),
    a = useResource((x) => x.product.activity()),
    org = repo.account.org;
  return (
    <Screen title="Home" refresh={r.reload}>
      <Text style={s.body}>
        Hiring at{' '}
        <Text style={{ fontFamily: fonts.head, color: C.ink, fontSize: 19 }}>
          {org?.name || 'Your company'}
        </Text>
      </Text>
      {permitted(org?.role, 'create_jobs') ? (
        <Button label="Post a job" icon="plus" onPress={() => manage()} />
      ) : (
        <Button label="Discover candidates" icon="discover" onPress={goDiscover} />
      )}
      <State error={r.error} onRetry={r.reload} />
      <Pressable accessibilityRole="button" onPress={goJobs}>
        <LinearGradient
          colors={['#202B6B', '#354A83']}
          style={{ padding: 21, borderRadius: 22, gap: 4 }}
        >
          <Text style={[s.badgeText, { color: '#E3EBFF' }]}>New applications</Text>
          <Text style={[s.title, { fontSize: 43, lineHeight: 49, color: C.white }]}>
            {r.data?.pending ?? '–'}
          </Text>
          <Text style={{ fontFamily: fonts.body, color: '#E3EBFF' }}>
            {r.data?.total ?? '–'} total applications
          </Text>
        </LinearGradient>
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Metric label="Open jobs" icon="jobs" tint={C.sea} value={r.data?.open} onPress={goJobs} />
        <Metric
          label="Matches"
          icon="match"
          tint={C.peach}
          value={r.data?.matches}
          onPress={() => nav.navigate('Messages')}
        />
      </View>
      <Label>Hosted events</Label>
      <View style={s.group}>
        <Row
          title="Events you host"
          detail="Registration, check-in and event reports"
          icon="events"
          onPress={() => go('/organizer/events', 'Hosted events')}
        />
      </View>
      <Label>Needs your attention</Label>
      {r.data?.attention.length ? (
        <View style={s.group}>
          {r.data.attention.map((x) => (
            <Row
              key={x.job.id}
              icon="apply"
              title={x.job.title}
              detail={x.count + ' waiting for a decision'}
              onPress={() => nav.navigate('Applicants', { job: x.job })}
            />
          ))}
        </View>
      ) : (
        <Text style={s.caption}>
          {r.loading
            ? 'Loading applications…'
            : r.error
              ? 'Application counts are unavailable.'
              : 'No applications waiting for a decision.'}
        </Text>
      )}
      <Label>Hiring tools</Label>
      <View style={s.group}>
        <Row title="Discover candidates" icon="discover" onPress={goDiscover} />
        <Row title="Jobs & applications" icon="jobs" onPress={goJobs} />
        {permitted(org?.role, 'view_analytics') ? (
          <Row
            title="Analytics"
            icon="chart"
            onPress={() =>
              repo.isDemo
                ? nav.navigate('HiringMetrics')
                : go('/employer-dashboard?tab=analytics', 'Hiring analytics')
            }
          />
        ) : null}
      </View>
      <Label>Recent activity</Label>
      <View style={s.group}>
        <Row
          icon="bell"
          title={a.data?.[0]?.title || 'View hiring activity'}
          detail={a.data?.[0]?.detail}
          onPress={() => nav.navigate('Activity')}
        />
      </View>
    </Screen>
  );
}

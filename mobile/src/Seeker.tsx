import React, { useState } from 'react';
import { Pressable, Share, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import QRCode from 'react-native-qrcode-svg';
import { Deck } from './Deck';
import { Icon } from './Icon';
import { Avatar, Button, C, fonts, Hero, Notice, Photo, Row, s, Screen, State, Tag } from './ui';
import {
  dateLabel,
  discoveryOrder,
  profileLink,
  statusLabel,
  type Job,
  type Person,
} from './model';
import { tap, useAction, useNav, useResource, useWorkspace, type Routes } from './session';

export function SeekerHome({ goJobs }: { goJobs: () => void }) {
  const { repo, returnEvent } = useWorkspace(),
    nav = useNav(),
    r = useResource((r) => r.getJobs());
  const first = repo.account.person.name.split(' ')[0],
    available = r.data ? discoveryOrder(r.data, new Set()) : [];
  return (
    <Screen refresh={r.reload}>
      <View style={{ gap: 5 }}>
        <Text style={s.over}>Your workspace</Text>
        <Text style={s.title}>Bon dia, {first}.</Text>
      </View>
      <Hero
        image="willemstad"
        over="Opportunity discovery"
        title={'Find your next\nopportunity.'}
        cta="Explore jobs"
        onPress={goJobs}
      />
      <View style={s.group}>
        <Row icon="events" tint={C.sky} title="My event pass & connections" onPress={returnEvent} />
      </View>
      <Text style={s.h2}>Your activity</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[
          { label: 'Saved', value: r.data?.saved.length, icon: 'saved' as const, color: C.peach },
          {
            label: 'Applications',
            value: r.data?.applications.length,
            icon: 'apply' as const,
            color: C.sea,
          },
        ].map((m) => (
          <Pressable
            key={m.label}
            accessibilityRole="button"
            accessibilityLabel={m.label}
            onPress={() => nav.navigate('Saved')}
            style={{ flex: 1, backgroundColor: m.color, borderRadius: 18, padding: 14, gap: 5 }}
          >
            <Icon name={m.icon} />
            <Text style={[s.title, { fontSize: 27 }]}>{m.value ?? '–'}</Text>
            <Text style={s.badgeText}>{m.label}</Text>
          </Pressable>
        ))}
      </View>
      <State error={r.error} onRetry={r.reload} />
      {available.length > 0 ? (
        <>
          <Text style={s.h2}>Explore next</Text>
          <View style={s.group}>
            <JobRow job={available[0]} />
          </View>
        </>
      ) : null}
      <View style={s.group}>
        <Row
          icon="card"
          title="Your digital card"
          detail="Share your professional profile"
          onPress={() => nav.navigate('Card')}
        />
      </View>
    </Screen>
  );
}
export function JobRow({ job, onPress }: { job: Job; onPress?: () => void }) {
  const nav = useNav();
  return (
    <Row
      avatar={<Avatar name={job.company} remote={job.companyLogo} local={job.art} size={46} />}
      title={job.title}
      detail={[job.company, job.location].filter(Boolean).join(' · ')}
      onPress={onPress || (() => nav.navigate('Vacancy', { job }))}
    />
  );
}
export function JobsScreen() {
  const { repo, invalidate } = useWorkspace(),
    nav = useNav(),
    r = useResource((r) => r.getJobs());
  const [dismissed, setDismissed] = useState(new Set<string>()),
    [note, setNote] = useState('');
  const visible = r.data ? discoveryOrder(r.data, dismissed) : [],
    current = visible[0];
  return (
    <Screen title="Jobs" refresh={r.reload}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <Text style={[s.title, { fontSize: 30, flex: 1 }]}>Discover</Text>
        <Button
          tone="light"
          small
          icon="saved"
          label="Saved & applied"
          onPress={() => nav.navigate('Saved')}
        />
      </View>
      <State loading={r.loading} error={r.error} onRetry={r.reload} />
      {current ? (
        <Deck
          key={current.id}
          id={current.id}
          category={current.kind}
          title={current.title}
          subtitle={current.company}
          location={current.location}
          skills={current.skills}
          image={current.image}
          art={current.art}
          onDetails={() => nav.navigate('Vacancy', { job: current })}
          onDecision={async (dir) => {
            await repo.saveJob(current, dir);
            return () => {
              setDismissed((old) => new Set([...old, current.id]));
              setNote(dir === 'right' ? 'Saved to your opportunities.' : 'Opportunity passed.');
              invalidate();
            };
          }}
        />
      ) : !r.loading && !r.error ? (
        <>
          <State empty="You’ve reached the end of your opportunities." />
          <Button
            label="Review passed opportunities"
            tone="light"
            onPress={() => {
              setDismissed(new Set());
              setNote('');
              void r.reload();
            }}
          />
        </>
      ) : null}
      <Notice text={note} />
    </Screen>
  );
}
export function SavedScreen() {
  const { repo, invalidate } = useWorkspace(),
    nav = useNav(),
    r = useResource((r) => r.getJobs()),
    a = useAction();
  return (
    <Screen title="Saved & applied" back refresh={r.reload}>
      <State error={r.error} loading={r.loading} onRetry={r.reload} />
      <Notice error text={a.error} />
      <Text style={s.h2}>Saved opportunities</Text>
      {r.data?.saved.length ? (
        r.data.saved.map((j) => (
          <View style={s.panel} key={j.id}>
            <JobRow job={j} />
            <Button
              label="Remove from saved"
              tone="plain"
              small
              disabled={a.busy}
              onPress={() =>
                void a.run(async () => {
                  await repo.removeSave(j.id);
                  invalidate();
                })
              }
            />
          </View>
        ))
      ) : r.data ? (
        <Text style={s.body}>Save a vacancy in Discover to keep it here.</Text>
      ) : null}
      <Text style={s.h2}>Applications</Text>
      {r.data?.applications.length ? (
        <View style={s.group}>
          {r.data.applications.map((row) => (
            <Row
              key={row.id}
              icon="apply"
              tint={C.sea}
              title={row.title}
              detail={row.company + ' · ' + dateLabel(row.date)}
              end={<Tag label={statusLabel[row.status]} />}
              onPress={
                r.data?.jobs.some((j) => j.id === row.jobId)
                  ? () =>
                      nav.navigate('Vacancy', {
                        job: r.data!.jobs.find((j) => j.id === row.jobId)!,
                      })
                  : undefined
              }
            />
          ))}
        </View>
      ) : r.data ? (
        <Text style={s.body}>Your submitted applications will appear here.</Text>
      ) : null}
    </Screen>
  );
}
export function VacancyScreen({ route }: NativeStackScreenProps<Routes, 'Vacancy'>) {
  const { job } = route.params,
    { repo, invalidate } = useWorkspace(),
    r = useResource((r) => r.getJobs(), job.id),
    a = useAction();
  const [note, setNote] = useState(''),
    [stage, setStage] = useState<'view' | 'confirm' | 'sent'>('view'),
    [ack, setAck] = useState('');
  const applied = r.data?.applications.find((v) => v.jobId === job.id),
    saved = r.data?.saved.some((v) => v.id === job.id);
  return (
    <Screen back title="Opportunity" refresh={r.reload}>
      {job.image || job.art ? (
        <Photo
          remote={job.image}
          local={job.art}
          style={{ height: 160, borderRadius: 20, width: '100%' }}
        />
      ) : null}
      <View style={{ gap: 7 }}>
        <Text style={s.over}>{job.company}</Text>
        <Text style={s.title}>{job.title}</Text>
        <Text style={s.body}>{[job.location, job.kind].filter(Boolean).join(' · ')}</Text>
      </View>
      <State loading={r.loading} error={r.error} onRetry={r.reload} />
      <Notice error text={a.error} />
      {applied || stage === 'sent' ? (
        <Notice
          text={
            'Application ' +
            (applied ? statusLabel[applied.status].toLowerCase() : 'submitted') +
            '. Track it in Saved & applied.'
          }
        />
      ) : stage === 'confirm' ? (
        <View style={s.panel}>
          <Text style={s.h2}>Send your application</Text>
          <Text style={s.body}>{job.company} will receive your LANSA profile.</Text>
          <Text style={s.caption}>Message for the hiring team (optional)</Text>
          <TextInput
            style={[s.input, { minHeight: 84, textAlignVertical: 'top' }]}
            accessibilityLabel="Message for the hiring team"
            placeholder="Introduce yourself…"
            value={note}
            onChangeText={setNote}
            multiline
            maxLength={2000}
          />
          <Button
            label="Submit application"
            icon="apply"
            busy={a.busy}
            onPress={() =>
              void a.run(async () => {
                await repo.apply(job, note);
                setStage('sent');
                invalidate();
                tap(true);
              })
            }
          />
          <Button
            small
            tone="plain"
            label="Cancel"
            disabled={a.busy}
            onPress={() => setStage('view')}
          />
        </View>
      ) : (
        <Button
          label={job.active ? 'Apply for this role' : 'Vacancy closed'}
          icon="apply"
          disabled={!job.active || !r.data || !!r.error}
          onPress={() => setStage('confirm')}
        />
      )}
      <View style={s.panel}>
        <Text style={s.h2}>About the role</Text>
        <Text style={s.body}>{job.description || 'The employer has not added a description.'}</Text>
        {job.skills.length ? (
          <View style={s.tags}>
            {job.skills.map((v) => (
              <Tag key={v} label={v} color={C.sky} />
            ))}
          </View>
        ) : null}
      </View>
      {r.data ? (
        <Button
          tone="light"
          icon="saved"
          label={saved ? 'Remove from saved' : 'Save opportunity'}
          disabled={a.busy}
          onPress={() =>
            void a.run(async () => {
              if (saved) await repo.removeSave(job.id);
              else await repo.saveJob(job, 'right');
              setAck(saved ? 'Removed from saved.' : 'Opportunity saved.');
              invalidate();
            })
          }
        />
      ) : null}
      <Notice text={ack} />
    </Screen>
  );
}
export function ProfileContents({ p }: { p: Person }) {
  return (
    <>
      <View
        style={[s.panel, { alignItems: 'center', padding: 24, backgroundColor: C.peach, gap: 8 }]}
      >
        <Avatar name={p.name} remote={p.photo} local={p.art} size={94} />
        <Text style={[s.title, { textAlign: 'center', fontSize: 30 }]}>{p.name}</Text>
        {p.title ? <Text style={[s.body, { color: C.ink }]}>{p.title}</Text> : null}
        {p.location ? <Text style={s.caption}>{p.location}</Text> : null}
      </View>
      {p.about ? (
        <View style={s.panel}>
          <Text style={s.h2}>About</Text>
          <Text style={s.body}>{p.about}</Text>
        </View>
      ) : null}
      {p.skills.length ? (
        <View style={s.panel}>
          <Text style={s.h2}>Skills</Text>
          <View style={s.tags}>
            {p.skills.map((v) => (
              <Tag key={v} label={v} color={C.sea} />
            ))}
          </View>
        </View>
      ) : null}
    </>
  );
}
export function ProfileScreen() {
  const { repo } = useWorkspace(),
    nav = useNav();
  return (
    <Screen title="Profile">
      <ProfileContents p={repo.account.person} />
      <Button label="Show my digital card" icon="card" onPress={() => nav.navigate('Card')} />
    </Screen>
  );
}
export function PublicPersonScreen({ route }: NativeStackScreenProps<Routes, 'Person'>) {
  return (
    <Screen title="Profile" back>
      <ProfileContents p={route.params.person} />
    </Screen>
  );
}
export function CardScreen() {
  const { repo } = useWorkspace(),
    p = repo.account.person;
  const url = repo.isDemo ? 'https://lansa.online' : profileLink(p);
  return (
    <Screen title="Digital card" back>
      <View style={[s.panel, { alignItems: 'center', paddingVertical: 28, gap: 14 }]}>
        <Avatar name={p.name} local={p.art} remote={p.photo} size={65} />
        <Text style={s.h2}>{p.name}</Text>
        <Text style={s.caption}>{p.title}</Text>
        <View style={{ padding: 14, backgroundColor: C.white }}>
          <QRCode size={192} value={url} color={C.ink} backgroundColor={C.white} />
        </View>
        <Text style={[s.caption, { textAlign: 'center' }]}>
          {repo.isDemo ? 'Sample QR opens the LANSA homepage.' : 'Scan to open my LANSA profile.'}
        </Text>
      </View>
      <Button
        label={repo.isDemo ? 'Share LANSA' : 'Share my profile'}
        icon="share"
        onPress={() => void Share.share({ message: url }).catch(() => {})}
      />
    </Screen>
  );
}

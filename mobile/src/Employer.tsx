import { useDestination, permitted, useVacancyAction } from './WorkspaceHome';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Deck } from './Deck';
import { Avatar, Button, C, Notice, Row, s, Screen, State, Tag } from './ui';
import { canReview, canViewApplicants, dateLabel, statusLabel } from './model';
import { tap, useAction, useNav, useResource, useWorkspace, type Routes } from './session';

export function CompanyScreen() {
  const go = useDestination();
  const { repo, changeOrg, returnEvent } = useWorkspace(),
    { org, memberships, person } = repo.account;
  return (
    <Screen title="Company">
      <View
        style={[s.panel, { alignItems: 'center', paddingVertical: 26, backgroundColor: C.sky }]}
      >
        <Avatar name={org?.name || 'Company'} remote={org?.logo} size={72} />
        <Text style={s.title}>{org?.name || 'No active company'}</Text>
        {org ? <Tag label={org.role} color={C.white} /> : null}
      </View>
      <Text style={s.h2}>Your account</Text>
      <View style={s.group}>
        <Row
          avatar={<Avatar name={person.name} remote={person.photo} local={person.art} />}
          title={person.name}
          detail={person.title || 'Employer'}
        />
      </View>
      {memberships.length > 1 ? (
        <>
          <Text style={s.h2}>Switch company</Text>
          <View style={s.group}>
            {memberships.map((m) => (
              <Row
                key={m.id}
                icon="company"
                title={m.name}
                detail={m.role}
                end={m.id === org?.id ? <Tag label="Current" /> : undefined}
                onPress={() => changeOrg(m)}
              />
            ))}
          </View>
        </>
      ) : null}
      <Text style={s.h2}>Company workspace</Text>
      <View style={s.group}>
        <Row
          title="Company details"
          icon="company"
          onPress={() => go('/organization/settings?section=general', 'Company details')}
        />
        <Row
          title="Team members"
          icon="connections"
          onPress={() => go('/organization/settings?section=members', 'Team members')}
        />
        <Row
          title="Invitations"
          icon="mail"
          onPress={() => go('/organization/settings?section=invitations', 'Invitations')}
        />
        <Row
          title="Join requests"
          icon="teamAdd"
          onPress={() => go('/organization/settings?section=requests', 'Join requests')}
        />
        <Row
          title="Find events"
          detail="Your passes & open events"
          icon="events"
          onPress={() => returnEvent('events')}
        />
        <Row
          title="My connections"
          detail="People you met at events"
          icon="connections"
          onPress={() => returnEvent('contacts')}
        />
        <Row
          title="Organize events"
          detail="Pages, guests & check-in"
          icon="plus"
          onPress={() => go('/organizer/events', 'Organize events')}
        />
      </View>
    </Screen>
  );
}
export function EmployerJobs() {
  const manage = useVacancyAction();
  const { repo } = useWorkspace(),
    nav = useNav(),
    r = useResource((r) => r.getCompanyJobs());
  return (
    <Screen title="Jobs" refresh={r.reload}>
      <View style={{ gap: 4 }}>
        <Text style={s.over}>{repo.account.org?.name || 'Hiring'}</Text>
        <Text style={s.title}>Your vacancies</Text>
      </View>
      {permitted(repo.account.org?.role, 'create_jobs') ? (
        <Button label="Post a job" icon="plus" onPress={() => manage()} />
      ) : null}
      <State
        loading={r.loading}
        error={r.error}
        empty={r.data?.length === 0 ? 'No vacancies for this company yet.' : undefined}
        onRetry={r.reload}
      />
      {r.data?.map((j) => (
        <View key={j.id} style={s.panel}>
          <Tag label={j.active ? 'Open' : 'Closed'} color={j.active ? C.sea : C.soft} />
          <Text style={s.h2}>{j.title}</Text>
          <Text style={s.caption}>{[j.location, j.kind].filter(Boolean).join(' · ')}</Text>
          {permitted(repo.account.org?.role, 'edit_jobs') ? (
            <Button tone="plain" small label="Edit vacancy" icon="edit" onPress={() => manage(j)} />
          ) : null}
          {canViewApplicants(repo.account) ? (
            <Button
              label="View applicants"
              icon="connections"
              tone="light"
              onPress={() => nav.navigate('Applicants', { job: j })}
            />
          ) : null}
        </View>
      ))}
    </Screen>
  );
}
export function ApplicantsScreen({ route }: NativeStackScreenProps<Routes, 'Applicants'>) {
  const { job } = route.params,
    { repo, invalidate } = useWorkspace(),
    nav = useNav(),
    r = useResource((r) => r.getApplicants(job), job.id),
    a = useAction();
  const [confirm, setConfirm] = useState<{ id: string; decision: 'accepted' | 'declined' } | null>(
      null,
    ),
    [notice, setNotice] = useState('');
  return (
    <Screen title="Applicants" back refresh={r.reload}>
      <View style={{ gap: 4 }}>
        <Text style={s.over}>{job.company}</Text>
        <Text style={s.title}>{job.title}</Text>
      </View>
      <State
        error={r.error}
        loading={r.loading}
        empty={
          r.data?.length === 0
            ? 'Applications will appear here when someone applies to this vacancy.'
            : undefined
        }
        onRetry={r.reload}
      />
      <Notice error text={a.error} />
      <Notice text={notice} />
      {r.data?.map((row) => (
        <View key={row.id} style={s.panel}>
          <Row
            avatar={
              <Avatar
                name={row.applicant.name}
                remote={row.applicant.photo}
                local={row.applicant.art}
              />
            }
            title={row.applicant.name}
            detail={row.applicant.title}
            onPress={() => nav.navigate('Person', { person: row.applicant })}
          />
          <View style={s.tags}>
            <Tag
              label={statusLabel[row.status]}
              color={row.status === 'declined' ? C.peach : C.sea}
            />
            <Tag label={dateLabel(row.date)} color={C.soft} />
          </View>
          {row.note ? <Text style={s.body}>{row.note}</Text> : null}
          {canReview(repo.account) && row.status === 'pending' ? (
            confirm?.id === row.id ? (
              <>
                <Text style={s.body}>
                  {confirm.decision === 'accepted' ? 'Accept' : 'Decline'}{' '}
                  {row.applicant.name.split(' ')[0]}’s application?
                </Text>
                <Button
                  label={confirm.decision === 'accepted' ? 'Confirm acceptance' : 'Confirm decline'}
                  busy={a.busy}
                  onPress={() =>
                    void a.run(async () => {
                      await repo.review(row, confirm.decision);
                      setNotice('Application ' + confirm.decision + '.');
                      setConfirm(null);
                      invalidate();
                      tap(true);
                    })
                  }
                />
                <Button
                  label="Cancel"
                  tone="plain"
                  small
                  disabled={a.busy}
                  onPress={() => setConfirm(null)}
                />
              </>
            ) : (
              <View style={s.inline}>
                <View style={{ flex: 1 }}>
                  <Button
                    label="Accept"
                    icon="check"
                    small
                    onPress={() => setConfirm({ id: row.id, decision: 'accepted' })}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Button
                    label="Decline"
                    tone="light"
                    small
                    onPress={() => setConfirm({ id: row.id, decision: 'declined' })}
                  />
                </View>
              </View>
            )
          ) : null}
        </View>
      ))}
    </Screen>
  );
}
export function CandidateScreen() {
  const { repo, invalidate } = useWorkspace(),
    nav = useNav(),
    r = useResource((r) => r.getCandidates()),
    a = useAction();
  const [excluded, setExcluded] = useState(new Set<string>()),
    [undo, setUndo] = useState<{ id: string; personId: string } | null>(null),
    [note, setNote] = useState('');
  const [query, setQuery] = useState('');
  const current = r.data?.find(
    (p) =>
      !excluded.has(p.id) &&
      [p.name, p.title, p.location, ...p.skills]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <Screen title="Discover" refresh={r.reload}>
      <View style={{ gap: 4 }}>
        <Text style={s.over}>{repo.account.org?.name || 'Hiring'}</Text>
        <Text style={s.title}>Discover talent</Text>
      </View>
      <TextInput
        style={s.input}
        accessibilityLabel="Filter candidates"
        placeholder="Filter by name, location or skill"
        value={query}
        onChangeText={setQuery}
      />
      <State error={r.error} loading={r.loading} onRetry={r.reload} />
      {current ? (
        <Deck
          key={current.id}
          employer
          id={current.id}
          category="Certified talent"
          title={current.name}
          subtitle={current.title}
          location={current.location}
          skills={current.skills}
          image={current.photo}
          art={current.art}
          onDetails={() => nav.navigate('Person', { person: current })}
          onDecision={async (dir) => {
            const result = await repo.decide(current, dir);
            return () => {
              setExcluded((prev) => new Set([...prev, current.id]));
              setUndo(dir === 'left' ? { id: result.id, personId: current.id } : null);
              setNote(
                result.match
                  ? 'You have a new match. Open Inbox to connect.'
                  : dir === 'right'
                    ? 'Interest sent.'
                    : 'Profile passed.',
              );
              invalidate();
            };
          }}
        />
      ) : !r.loading && !r.error ? (
        <State empty="You’ve reviewed the available profiles." />
      ) : null}
      <Notice text={note} />
      <Notice error text={a.error} />
      {undo ? (
        <Button
          label="Undo last pass"
          icon="refresh"
          tone="light"
          busy={a.busy}
          onPress={() =>
            void a.run(async () => {
              await repo.undoPass(undo.id);
              setExcluded((prev) => {
                const next = new Set(prev);
                next.delete(undo.personId);
                return next;
              });
              setNote('Profile restored to Discover.');
              setUndo(null);
              invalidate();
            })
          }
        />
      ) : null}
    </Screen>
  );
}

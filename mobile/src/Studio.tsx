import { useState } from 'react';
import { Image, Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  FEED_CATEGORIES,
  categoryLabel,
  isSafeHttpsUrl,
  validatePost,
  type FeedCategory,
  type FeedFilter,
} from '../../src/components/feed/careerFeedModel';
import { Avatar, Button, C, fonts, Notice, Row, s, Screen, State, Tag } from './ui';
import { dateLabel } from './model';
import { useNav, useAction, useResource, useWorkspace, type Routes } from './session';
import { useWorkflow } from './workflows/Workflow';
import { permitted } from './WorkspaceHome';

function Field({
  name,
  value,
  change,
  multi = false,
  max = 180,
}: {
  name: string;
  value: string;
  change: (s: string) => void;
  multi?: boolean;
  max?: number;
}) {
  return (
    <View style={{ gap: 5 }}>
      <Text style={s.badgeText}>{name}</Text>
      <TextInput
        accessibilityLabel={name}
        value={value}
        onChangeText={change}
        multiline={multi}
        maxLength={max}
        style={[s.input, multi && { minHeight: 96, textAlignVertical: 'top' }]}
      />
    </View>
  );
}
function Choice({
  label,
  current,
  choose,
}: {
  label: string;
  current: boolean;
  choose: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: current }}
      onPress={choose}
      style={{
        borderRadius: 24,
        minHeight: 39,
        paddingHorizontal: 14,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: current ? C.ink : C.white,
        borderColor: current ? C.ink : C.line,
        borderWidth: 1,
      }}
    >
      <Text style={{ fontFamily: fonts.strong, fontSize: 13, color: current ? C.white : C.ink }}>
        {label}
      </Text>
    </Pressable>
  );
}
export function FeedScreen({ route }: NativeStackScreenProps<Routes, 'Feed'>) {
  const { repo, invalidate } = useWorkspace(),
    open = useWorkflow(),
    a = useAction();
  const [filter, setFilter] = useState<FeedFilter>('all'),
    [compose, setCompose] = useState(!!route.params?.compose),
    [category, setCategory] = useState<FeedCategory>('update'),
    [title, setTitle] = useState(''),
    [body, setBody] = useState(''),
    [url, setUrl] = useState(''),
    [ack, notice] = useState('');
  const list = useResource((x) => x.product.stories(filter), filter);
  return (
    <Screen title="Feed" back refresh={list.reload}>
      <Text style={s.title}>Career feed</Text>
      {compose ? (
        <View style={s.panel}>
          <Text style={s.h2}>Share an update</Text>
          <View style={s.tags}>
            {FEED_CATEGORIES.map((c) => (
              <Choice
                key={c.id}
                label={c.label}
                current={category === c.id}
                choose={() => setCategory(c.id)}
              />
            ))}
          </View>
          <Field
            name={category === 'work_sample' ? 'Work sample title' : 'Title (optional)'}
            value={title}
            change={setTitle}
            max={120}
          />
          <Field name="Your update" value={body} change={setBody} multi max={600} />
          <Text style={s.caption}>{body.length}/600</Text>
          <Field name="Link (optional)" value={url} change={setUrl} max={500} />
          {!repo.isDemo ? (
            <Button
              label="Add a picture"
              icon="image"
              tone="light"
              onPress={() =>
                open({
                  path: '/feed?compose=1',
                  title: 'Post with a picture',
                  onReturn: invalidate,
                })
              }
            />
          ) : null}
          <Notice error text={a.error} />
          <Button
            label="Publish post"
            disabled={!body.trim()}
            busy={a.busy}
            onPress={() =>
              void a.run(async () => {
                const v = validatePost({ category, title, body, work_url: url });
                if (!v.ok) throw new Error(Object.values(v.errors)[0]);
                await repo.product.publish(v.value);
                setBody('');
                setTitle('');
                setUrl('');
                setCompose(false);
                setFilter('all');
                notice('Post published.');
                invalidate();
              })
            }
          />
          <Button label="Cancel" small tone="plain" onPress={() => setCompose(false)} />
        </View>
      ) : (
        <Button
          label="Share an update"
          icon="plus"
          onPress={() => {
            notice('');
            setCompose(true);
          }}
        />
      )}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 6 }}
      >
        {[{ id: 'all', label: 'All' }, ...FEED_CATEGORIES, { id: 'saved', label: 'Saved' }].map(
          (c) => (
            <Choice
              key={c.id}
              label={c.label}
              current={filter === c.id}
              choose={() => setFilter(c.id as FeedFilter)}
            />
          ),
        )}
      </ScrollView>
      {!compose ? <Notice error text={a.error} /> : null}
      <Notice text={ack} />
      <State
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        empty={list.data?.length === 0 ? 'No posts here yet.' : undefined}
      />
      {list.data?.map((p) => (
        <View key={p.id} style={s.panel}>
          <View style={s.inline}>
            <Avatar name={p.author} remote={p.portrait} />
            <View style={{ flex: 1 }}>
              <Text style={[s.badgeText, { fontSize: 15 }]}>{p.author}</Text>
              <Text numberOfLines={1} style={s.caption}>
                {p.caption || 'LANSA member'}
              </Text>
            </View>
            <Text style={s.caption}>{dateLabel(p.date)}</Text>
          </View>
          <Tag label={categoryLabel(p.category)} color={C.peach} />
          {p.title ? <Text style={s.h2}>{p.title}</Text> : null}
          <Text style={s.body}>{p.body}</Text>
          {p.image ? (
            <Image
              accessibilityLabel={p.title || 'Post picture'}
              source={{ uri: p.image }}
              style={{ width: '100%', height: 220, borderRadius: 14 }}
            />
          ) : null}
          {p.workUrl && isSafeHttpsUrl(p.workUrl) ? (
            <Button
              small
              tone="light"
              label="View work"
              onPress={() => void Linking.openURL(p.workUrl!)}
            />
          ) : null}
          <Button
            small
            tone="plain"
            label={p.saved ? 'Remove bookmark' : 'Save post'}
            icon="saved"
            disabled={a.busy}
            onPress={() =>
              void a.run(async () => {
                await repo.product.bookmark(p.id, !p.saved);
                invalidate();
              })
            }
          />
        </View>
      ))}
    </Screen>
  );
}
export function ActivityScreen() {
  const r = useResource((x) => x.product.activity());
  return (
    <Screen back title="Recent activity" refresh={r.reload}>
      <State
        error={r.error}
        loading={r.loading}
        empty={r.data?.length === 0 ? 'Your account activity will appear here.' : undefined}
        onRetry={r.reload}
      />
      {r.data?.map((x) => (
        <View style={s.panel} key={x.id}>
          <Text style={s.caption}>{dateLabel(x.date)}</Text>
          <Text style={s.h2}>{x.title}</Text>
          <Text style={s.body}>{x.detail}</Text>
        </View>
      ))}
    </Screen>
  );
}
export function EditProfile({ route }: NativeStackScreenProps<Routes, 'EditProfile'>) {
  const { repo, invalidate } = useWorkspace(),
    nav = useNav(),
    a = useAction(),
    p = route.params.person;
  const [name, setName] = useState(p.name),
    [title, setTitle] = useState(p.title),
    [location, setLocation] = useState(p.location),
    [about, setAbout] = useState(p.about);
  return (
    <Screen title="Edit profile" back>
      <Field name="Full name" value={name} change={setName} />
      <Field name="Professional title" value={title} change={setTitle} />
      <Field name="Location" value={location} change={setLocation} />
      <Field name="About me" value={about} change={setAbout} multi max={2000} />
      <Notice error text={a.error} />
      <Button
        label="Save changes"
        disabled={!name.trim()}
        busy={a.busy}
        onPress={() =>
          void a.run(async () => {
            await repo.product.updateBasics({ name, title, location, about });
            invalidate();
            nav.goBack();
          })
        }
      />
    </Screen>
  );
}
export function ManageVacancy({ route }: NativeStackScreenProps<Routes, 'ManageVacancy'>) {
  const { repo, invalidate } = useWorkspace(),
    nav = useNav(),
    a = useAction(),
    open = useWorkflow(),
    job = route.params.job;
  const [title, setTitle] = useState(job?.title || ''),
    [description, setDescription] = useState(job?.description || ''),
    [location, setLocation] = useState(job?.location || ''),
    [kind, setKind] = useState(job?.kind || 'Full-time'),
    [active, setActive] = useState(job?.active ?? true);
  const label = job ? 'Edit vacancy' : 'Post a job';
  if (!permitted(repo.account.org?.role, job ? 'edit_jobs' : 'create_jobs'))
    return (
      <Screen title={label} back>
        <State empty="Your company role can view this vacancy." />
      </Screen>
    );
  if (!repo.product.saveSampleJob)
    return (
      <Screen title={label} back>
        <Text style={s.h2}>{repo.account.org?.name}</Text>
        <Text style={s.body}>
          Use your company’s hiring workspace to manage this listing, its requirements, and who can
          apply.
        </Text>
        <Button
          label="Open hiring workspace"
          icon="jobs"
          onPress={() =>
            open({ path: '/employer-dashboard?tab=jobs', title: label, onReturn: invalidate })
          }
        />
      </Screen>
    );
  return (
    <Screen title={label} back>
      <Text style={s.over}>{repo.account.org?.name}</Text>
      <Field name="Job title" value={title} change={setTitle} />
      <Field name="Description" value={description} change={setDescription} multi max={2500} />
      <Field name="Job location" value={location} change={setLocation} />
      <Text style={s.badgeText}>Employment type</Text>
      <View style={s.tags}>
        {['Full-time', 'Part-time', 'Contract', 'Internship'].map((t) => (
          <Choice key={t} label={t} current={kind === t} choose={() => setKind(t)} />
        ))}
      </View>
      <Text style={s.badgeText}>Listing status</Text>
      <View style={s.inline}>
        <Choice label="Open" current={active} choose={() => setActive(true)} />
        <Choice label="Closed" current={!active} choose={() => setActive(false)} />
      </View>
      <Notice error text={a.error} />
      <Button
        label={job ? 'Save vacancy' : 'Publish vacancy'}
        busy={a.busy}
        disabled={!title.trim() || !description.trim()}
        onPress={() =>
          void a.run(async () => {
            await repo.product.saveSampleJob!(
              {
                title: title.trim(),
                description: description.trim(),
                location: location.trim(),
                kind,
                active,
              },
              job?.id,
            );
            invalidate();
            nav.goBack();
          })
        }
      />
    </Screen>
  );
}
export function HiringMetrics() {
  const r = useResource((x) => x.product.hiring());
  return (
    <Screen title="Hiring analytics" back refresh={r.reload}>
      <State loading={r.loading} error={r.error} onRetry={r.reload} />
      <View style={s.group}>
        {[
          ['Open jobs', r.data?.open],
          ['Applications', r.data?.total],
          ['Pending review', r.data?.pending],
          ['Matches', r.data?.matches],
        ].map(([name, num]) => (
          <Row
            key={String(name)}
            title={String(name)}
            end={<Text style={s.h2}>{num ?? '–'}</Text>}
          />
        ))}
      </View>
    </Screen>
  );
}

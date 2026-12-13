import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Avatar, Button, C, Notice, Row, s, Screen, State } from './ui';
import { useAction, useNav, useResource, useWorkspace, type Routes } from './session';
export function InboxScreen() {
  const nav = useNav(),
    r = useResource((r) => r.getInbox());
  return (
    <Screen title="Inbox" refresh={r.reload}>
      <Text style={s.title}>Messages</Text>
      <State
        loading={r.loading}
        error={r.error}
        empty={
          r.data?.length === 0
            ? 'Your conversations with LANSA connections will appear here.'
            : undefined
        }
        onRetry={r.reload}
      />
      {r.data?.length ? (
        <View style={s.group}>
          {r.data.map((t) => (
            <Row
              key={t.id}
              avatar={<Avatar name={t.name} remote={t.photo} />}
              title={t.name}
              detail={t.subtitle}
              onPress={() => nav.navigate('Conversation', { thread: t })}
            />
          ))}
        </View>
      ) : null}
    </Screen>
  );
}
export function ConversationScreen({ route }: NativeStackScreenProps<Routes, 'Conversation'>) {
  const { thread } = route.params,
    { repo, invalidate } = useWorkspace(),
    r = useResource((r) => r.getMessages(thread.id), thread.id),
    a = useAction();
  const [draft, setDraft] = useState(''),
    ins = useSafeAreaInsets(),
    scroll = useRef<React.ComponentRef<typeof ScrollView>>(null),
    atBottom = useRef(true);
  return (
    <Screen title={thread.name} back fixed>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 18, gap: 10, flexGrow: 1 }}
          onScroll={(e) => {
            const n = e.nativeEvent;
            atBottom.current =
              n.contentSize.height - n.layoutMeasurement.height - n.contentOffset.y < 80;
          }}
          scrollEventThrottle={80}
          onContentSizeChange={() => {
            if (atBottom.current) scroll.current?.scrollToEnd({ animated: false });
          }}
        >
          <State
            loading={r.loading}
            error={r.error}
            empty={r.data?.length === 0 ? 'Start the conversation.' : undefined}
            onRetry={r.reload}
          />
          {r.data?.map((m) => (
            <View
              key={m.id}
              style={{
                maxWidth: '84%',
                alignSelf: m.mine ? 'flex-end' : 'flex-start',
                borderRadius: 17,
                paddingHorizontal: 14,
                paddingVertical: 10,
                backgroundColor: m.mine ? C.ink : C.white,
                borderColor: C.line,
                borderWidth: m.mine ? 0 : 1,
              }}
            >
              <Text style={[s.body, { color: m.mine ? C.white : C.dark }]}>{m.body}</Text>
            </View>
          ))}
        </ScrollView>
        <View
          style={{
            paddingHorizontal: 16,
            paddingTop: 9,
            paddingBottom: Math.max(ins.bottom, 14),
            borderTopWidth: 1,
            borderColor: C.line,
            backgroundColor: C.white,
            gap: 6,
          }}
        >
          <Notice error text={a.error} />
          {thread.active ? (
            <View style={s.inline}>
              <TextInput
                accessibilityLabel="Message"
                placeholder="Write a message…"
                value={draft}
                onChangeText={setDraft}
                maxLength={4000}
                editable={!a.busy}
                style={[s.input, { flex: 1 }]}
              />
              <Button
                small
                label="Send"
                busy={a.busy}
                disabled={!draft.trim()}
                onPress={() =>
                  void a.run(async () => {
                    await repo.send(thread.id, draft);
                    setDraft('');
                    atBottom.current = true;
                    invalidate();
                  })
                }
              />
            </View>
          ) : (
            <Text style={s.caption}>This conversation is read-only.</Text>
          )}
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

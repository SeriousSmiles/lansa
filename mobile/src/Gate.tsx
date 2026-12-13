import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import * as Linking from 'expo-linking';
import * as Browser from 'expo-web-browser';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Intro } from './events/Intro';
import { inviteSlug } from './events/store';
import { Reference } from './reference/Reference';
import { useWorkflow } from './workflows/Workflow';
import { Button, C, Notice, s } from './ui';
import { client } from './client';
import { presentationOnly } from './presentation';
import { useAction } from './session';

export function Gate({
  demo,
  enter,
}: {
  demo: () => void;
  enter: (id: string, email: string, confirmed?: string) => void;
}) {
  const [page, show] = useState<'intro' | 'login' | 'invite'>('intro'),
    [invite, setInvite] = useState('');
  const ins = useSafeAreaInsets(),
    a = useAction(),
    open = useWorkflow();
  const useSession = async () => {
    const { data, error } = await client().auth.getSession();
    if (error) throw error;
    if (data.session) {
      const u = data.session.user;
      enter(u.id, u.email || '', u.email_confirmed_at);
      return true;
    }
    return false;
  };
  const signIn = () =>
    void a.run(async () => {
      if (presentationOnly || !(await useSession())) show('login');
    });
  const tools = (path: string, title: string) =>
    open({
      path,
      title,
      demo: presentationOnly,
      onReturn: () => {
        if (!presentationOnly)
          void a.run(async () => {
            await useSession();
          });
      },
    });
  if (page === 'intro')
    return <Intro startDemo={demo} signIn={signIn} invite={() => show('invite')} />;
  if (page === 'invite')
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: '#FFF7EE',
          paddingTop: ins.top + 35,
          paddingHorizontal: 23,
          gap: 17,
        }}
      >
        <Text style={s.title}>Open your event.</Text>
        <Text style={s.body}>
          Paste the LANSA invitation your host shared. You can register and get your pass here.
        </Text>
        <TextInput
          accessibilityLabel="Invitation link"
          value={invite}
          onChangeText={setInvite}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="https://lansa.online/e/…"
          style={s.input}
        />
        <Button
          label="Open invitation"
          disabled={!inviteSlug(invite)}
          icon="events"
          onPress={() => tools('/e/' + inviteSlug(invite), 'Event registration')}
        />
        <Button label="I already have a LANSA account" tone="light" onPress={signIn} />
        <Button label="Back" tone="plain" onPress={() => show('intro')} />
        <Notice error text={a.error} />
      </View>
    );
  return (
    <View
      style={{ flex: 1, paddingTop: ins.top, paddingBottom: ins.bottom, backgroundColor: C.white }}
    >
      <Reference
        state={{ path: '/login', user: null, demo: presentationOnly }}
        handle={async (action, args) => {
          if (action === 'location') return;
          if (action === 'navigate') {
            if (args.path === '/') {
              if (!presentationOnly) await useSession();
              return;
            }
            if (args.path === '/forgot-password' || args.path === '/signup') {
              tools(args.path, args.path === '/signup' ? 'Create an account' : 'Reset password');
              return;
            }
            throw new Error('Page unavailable.');
          }
          if (action === 'login' || action === 'google') {
            if (presentationOnly)
              throw new Error(
                'This is the offline rehearsal. Tap “Use the sample account” below to continue.',
              );
            const auth = client().auth;
            if (action === 'login') {
              const { error } = await auth.signInWithPassword({
                email: String(args.email).trim(),
                password: String(args.password),
              });
              if (error) throw error;
            } else {
              const redirectTo = Linking.createURL('auth/callback');
              const { data, error } = await auth.signInWithOAuth({
                provider: 'google',
                options: { redirectTo, skipBrowserRedirect: true },
              });
              if (error || !data.url)
                throw new Error(error?.message || 'Google sign-in is unavailable.');
              const result = await Browser.openAuthSessionAsync(data.url, redirectTo);
              if (result.type !== 'success') throw new Error('Google sign-in was closed.');
              const code = new URL(result.url).searchParams.get('code');
              if (!code)
                throw new Error('Google sign-in could not return to the app. Sign in with email.');
              const saved = await auth.exchangeCodeForSession(code);
              if (saved.error) throw saved.error;
            }
            await useSession();
            return;
          }
          throw new Error('Action unavailable.');
        }}
      />
      <View
        style={{
          minHeight: 42,
          paddingHorizontal: 20,
          borderTopWidth: 1,
          borderColor: C.line,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Pressable accessibilityRole="button" onPress={() => show('intro')} hitSlop={6}>
          <Text style={s.badgeText}>‹ Introduction</Text>
        </Pressable>
        {presentationOnly ? (
          <Pressable accessibilityRole="button" onPress={demo} hitSlop={6}>
            <Text style={s.badgeText}>Use the sample account</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

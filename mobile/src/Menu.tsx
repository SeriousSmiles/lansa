import { useState } from 'react';
import { Text, View } from 'react-native';
import { Avatar, Button, C, Notice, Row, s, Screen } from './ui';
import { useAction, useNav, useWorkspace } from './session';
import { SEEKER_MENU } from '../../src/components/mobile/app/seekerNavModel';
import { useDestination } from './WorkspaceHome';
import type { LansaIconName } from './Icon';
export function MenuScreen() {
  const go = useDestination(),
    nav = useNav();
  return (
    <Screen title="Everything in LANSA" back>
      {SEEKER_MENU.map((group) => (
        <View key={group.title} style={{ gap: 8 }}>
          <Text style={s.h2}>{group.title}</Text>
          <View style={s.group}>
            {group.items.map((item) => (
              <Row
                key={item.id}
                icon={item.icon as LansaIconName}
                tint={
                  group.tone === 'mango' ? '#FFE9C7' : group.tone === 'lagoon' ? C.sea : C.peach
                }
                title={item.label}
                onPress={() => go(item.route, item.label)}
              />
            ))}
          </View>
        </View>
      ))}
      <View style={s.group}>
        <Row title="Account" icon="profile" onPress={() => nav.navigate('Account')} />
      </View>
    </Screen>
  );
}
export function AccountScreen() {
  const { repo, switchRole, restart, leave, returnEvent } = useWorkspace(),
    [confirm, setConfirm] = useState(false),
    a = useAction(),
    p = repo.account.person;
  return (
    <Screen title={repo.isDemo ? 'Demo controls' : 'Account'} back>
      <View style={s.panel}>
        <Row
          avatar={<Avatar name={p.name} local={p.art} remote={p.photo} />}
          title={p.name}
          detail={repo.account.role === 'seeker' ? 'Opportunity seeker' : 'Employer'}
        />
      </View>
      <Button label="Return to my event" icon="events" tone="light" onPress={returnEvent} />
      {repo.isDemo ? (
        <>
          <Text style={s.body}>
            Both roles share this rehearsal on your device. Switch roles to see the other side of an
            application or message.
          </Text>
          <Button
            label={repo.account.role === 'seeker' ? 'Switch to employer' : 'Switch to seeker'}
            icon="connections"
            onPress={switchRole}
          />
          {confirm ? (
            <View style={s.panel}>
              <Text style={s.body}>
                Clear the sample applications, saved opportunities, and messages from this
                rehearsal?
              </Text>
              <Button label="Reset rehearsal" tone="danger" onPress={restart} />
              <Button label="Keep rehearsal" tone="plain" small onPress={() => setConfirm(false)} />
            </View>
          ) : (
            <Button
              label="Start demo over"
              tone="light"
              icon="refresh"
              onPress={() => setConfirm(true)}
            />
          )}
        </>
      ) : (
        <Text style={s.body}>You’re signed in to LANSA. Changes sync with your web account.</Text>
      )}
      <Notice error text={a.error} />
      <Button
        label={repo.isDemo ? 'Exit demo' : 'Sign out'}
        tone="plain"
        icon="logout"
        busy={a.busy}
        onPress={() => void a.run(leave)}
      />
    </Screen>
  );
}

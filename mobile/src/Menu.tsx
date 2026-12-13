import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Avatar, Button, C, Notice, Row, s, Screen, web } from './ui';
import { useAction, useNav, useWorkspace } from './session';
export function MenuScreen() {
  const { repo } = useWorkspace(),
    nav = useNav();
  return (
    <Screen title="More" back>
      <Text style={s.h2}>Your tools</Text>
      <View style={s.group}>
        <Row
          icon="card"
          title="Digital card"
          detail="Show your profile QR"
          onPress={() => nav.navigate('Card')}
        />
        <Row
          icon="saved"
          tint={C.sea}
          title="Saved & applied"
          onPress={() => nav.navigate('Saved')}
        />
      </View>
      {!repo.isDemo ? (
        <>
          <Text style={s.h2}>On LANSA web</Text>
          <View style={s.group}>
            {(
              [
                { title: 'Feed', path: '/feed', icon: 'feed' },
                { title: 'Events', path: '/events', icon: 'events' },
                { title: 'Connections', path: '/connections', icon: 'connections' },
                { title: 'Resume editor', path: '/profile/resume-editor', icon: 'resume' },
                { title: 'Certification', path: '/certification', icon: 'certified' },
                { title: 'Career resources', path: '/resources', icon: 'learn' },
              ] as const
            ).map((item) => (
              <Row
                key={item.path}
                icon={item.icon}
                title={item.title}
                onPress={() => web(item.path)}
              />
            ))}
          </View>
        </>
      ) : null}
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

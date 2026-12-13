import React from 'react';
import { Linking, Text, View } from 'react-native';
import { Button, s } from '../ui';
export function Surface({
  url,
}: {
  url: string;
  postJob?: boolean;
  finish: React.RefObject<null | (() => Promise<void>)>;
  close: () => void;
}) {
  return (
    <View style={s.content}>
      <Text style={s.body}>Continue in LANSA with your account.</Text>
      <Button label="Open LANSA" onPress={() => void Linking.openURL(url)} />
    </View>
  );
}

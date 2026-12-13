import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
const key = 'lansa-mobile-return-to-events';
export async function rememberLive(on: boolean) {
  try {
    if (Platform.OS === 'web') {
      if (on) globalThis.localStorage.setItem(key, '1');
      else globalThis.localStorage.removeItem(key);
    } else if (on) await SecureStore.setItemAsync(key, '1');
    else await SecureStore.deleteItemAsync(key);
  } catch {
    /* Secure storage can be unavailable on shared browser profiles. */
  }
}
export async function returningLive() {
  try {
    return (
      (Platform.OS === 'web'
        ? globalThis.localStorage.getItem(key)
        : await SecureStore.getItemAsync(key)) === '1'
    );
  } catch {
    return false;
  }
}

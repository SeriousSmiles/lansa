import { AppState, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { createClient, processLock } from '@supabase/supabase-js';
import type { Database } from '../../src/integrations/supabase/types';
import { projectUrl, publicAnonKey } from './publicConfig';

// A session may exceed the Keychain value limit. Commit a new generation only
// after every chunk exists, so an interrupted refresh preserves the old session.
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
type Manifest = { generation: string; count: number };
async function manifest(key: string): Promise<Manifest | null> {
  const value = await SecureStore.getItemAsync(key, options);
  return value ? JSON.parse(value) : null;
}
const chunkKey = (key: string, m: Manifest, index: number) => [key, m.generation, index].join('.');
async function clearChunks(key: string, m: Manifest | null) {
  if (m)
    await Promise.all(
      Array.from({ length: m.count }, (_, i) =>
        SecureStore.deleteItemAsync(chunkKey(key, m, i), options),
      ),
    );
}
const storage = {
  async getItem(key: string) {
    if (Platform.OS === 'web') return globalThis.sessionStorage.getItem(key);
    const old = await manifest(key);
    if (!old) return null;
    const pieces = await Promise.all(
      Array.from({ length: old.count }, (_, i) =>
        SecureStore.getItemAsync(chunkKey(key, old, i), options),
      ),
    );
    return pieces.some((piece) => piece === null) ? null : pieces.join('');
  },
  async setItem(key: string, value: string) {
    if (Platform.OS === 'web') {
      globalThis.sessionStorage.setItem(key, value);
      return;
    }
    const old = await manifest(key);
    // 360 Unicode code points also fit when the user's display name is non-ASCII.
    const characters = Array.from(value);
    const m = {
      generation: Date.now().toString(36) + Math.random().toString(36).slice(2),
      count: Math.ceil(characters.length / 360),
    };
    try {
      for (let i = 0; i < m.count; i++)
        await SecureStore.setItemAsync(
          chunkKey(key, m, i),
          characters.slice(i * 360, (i + 1) * 360).join(''),
          options,
        );
      await SecureStore.setItemAsync(key, JSON.stringify(m), options);
    } catch (error) {
      await clearChunks(key, m).catch(() => {});
      throw error;
    }
    await clearChunks(key, old).catch(() => {});
  },
  async removeItem(key: string) {
    if (Platform.OS === 'web') {
      globalThis.sessionStorage.removeItem(key);
      return;
    }
    const old = await manifest(key);
    await SecureStore.deleteItemAsync(key, options);
    await clearChunks(key, old);
  },
};

let workflowOwnsRefresh = false;
export const workflowIsActive = () => workflowOwnsRefresh;
export async function handoffRefresh(active: boolean) {
  workflowOwnsRefresh = active;
  const auth = client().auth;
  if (active) await auth.stopAutoRefresh();
  else if (AppState.currentState === 'active') await auth.startAutoRefresh();
}

function create() {
  const client = createClient<Database>(projectUrl, publicAnonKey, {
    auth: {
      storage,
      flowType: 'pkce',
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      lock: processLock,
    },
  });
  if (Platform.OS !== 'web') {
    const sync = (state: string) =>
      state === 'active' && !workflowOwnsRefresh
        ? client.auth.startAutoRefresh()
        : client.auth.stopAutoRefresh();
    AppState.addEventListener('change', sync);
    if (AppState.currentState) sync(AppState.currentState);
  }
  return client;
}
// The rehearsal uses a separate repository and never initializes a live client.
let singleton: ReturnType<typeof create> | undefined;
export function client() {
  return (singleton ??= create());
}

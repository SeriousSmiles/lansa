import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  buildBusinessJourney,
  buildSeekerJourney,
  journeyTrack,
} from '../../src/lib/events/eventJourneyModel';
import React from 'react';

type State = {
  path: string;
  user: { id: string; email: string; email_confirmed_at: string } | null;
  demo: boolean;
  role?: string;
  complete?: boolean;
};
declare global {
  interface Window {
    lansaScan: () => Promise<string | null>;
    lansaSample: () => Promise<string>;
    lansaExport: (data: string, name: string) => Promise<unknown>;
    __LANSA_STATE__: State;
    ReactNativeWebView?: { postMessage: (m: string) => void };
    lansaReply: (v: { id: number; value?: unknown; error?: string }) => void;
  }
}
let sequence = 0;
const pending = new Map<number, { resolve: (v: any) => void; reject: (e: Error) => void }>();
window.lansaReply = ({ id, value, error }) => {
  const task = pending.get(id);
  if (!task) return;
  pending.delete(id);
  error ? task.reject(new Error(error)) : task.resolve(value);
};
export const state = () => window.__LANSA_STATE__;
export function ask<T = any>(action: string, args: any = {}): Promise<T> {
  const id = ++sequence;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    const data = JSON.stringify({ channel: 'lansa-local', id, action, args });
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(data);
    else window.parent.postMessage(data, '*');
  });
}
const session = () => (state().user ? { user: state().user } : null);
const auth = {
  getSession: async () => ({ data: { session: session() } }),
  onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
  updateUser: async () => ({ error: null }),
  signInWithPassword: ({ email, password }: { email: string; password: string }) =>
    signIn(email, password),
  signInWithOAuth: async () => {
    try {
      await ask('google');
      return { error: null };
    } catch (e) {
      return { error: e };
    }
  },
  signOut: async () => {
    await ask('exit');
    return { error: null };
  },
};
async function signIn(email: string, password: string) {
  try {
    await ask('login', { email, password });
    return { error: null };
  } catch (e) {
    return { error: e };
  }
}
export const supabase = { auth };
export const useAuth = () => ({ signIn });
export const useUnifiedAuth = () => ({
  user: state().user,
  session: session(),
  loading: false,
  userType: state().role,
  hasCompletedOnboarding: !!state().complete,
  signOut: auth.signOut,
});
export const fetchCampaignBySlug = (slug: string) => ask('event', { slug });
export const fetchListedEvents = () => ask('listed');
export const fetchMyEvents = () => ask('mine');
export const fetchOrganizerEvents = () => ask('hosted');
export const fetchConnections = () => ask('connections');
export const fetchSharedCard = (token: string) => ask('sharedCard', { token });
export const saveConnection = (token: string, method: string) => ask('connect', { token, method });
export const fetchHostName = () => ask('host');
export const fetchMyRegistration = () => ask('ticket');
export const fetchMyCard = () => ask('card');
export const fetchLatestCard = () => ask('latest');
export const fetchMyCampaignIds = () => ask('campaignIds');
export const saveMyCard = (_id: string, design: unknown) => ask('design', { id: _id, design });
export const registerForEvent = (form: unknown) => ask('join', form);
export const sendPassEmail = (id: string) => ask('mail', { id });
export const claimRsvpDraft = async () => null;
export const discardRsvpDraft = async () => {};
export const saveRsvpDraft = async () => {
  throw new Error('Open your event invitation to sign up.');
};
export const useProfileImage = () => ({
  uploadProfileImage: async (file: File) => {
    const uri = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(new Error('Could not read the picture.'));
      r.readAsDataURL(file);
    });
    return ask('portrait', { uri });
  },
});
export function useEventJourney() {
  const snap = state(),
    track = journeyTrack(snap.role, !!snap.complete),
    uid = snap.user?.id,
    qc = useQueryClient();
  const key = ['native-journey', uid, track];
  const result = useQuery({
    queryKey: key,
    queryFn: () => ask('journey', { track }),
    enabled: !!uid && track !== 'setup',
  });
  const update = useMutation({
    mutationFn: (patch: unknown) => ask('markJourney', { track, patch }),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });
  const facts = result.data?.facts;
  return {
    uid,
    track,
    journey: facts
      ? track === 'seeker'
        ? buildSeekerJourney(facts)
        : buildBusinessJourney(facts)
      : null,
    progress: result.data?.progress,
    mark: (patch: unknown) => update.mutate(patch),
  };
}
export const SEOHead = () => null;

window.addEventListener('message', (e) => {
  if (e.source === window.parent && e.data?.lansaReply) window.lansaReply(e.data.lansaReply);
});

window.lansaExport = (data, name) => ask('vcard', { data, name });

window.lansaScan = () => ask('camera');
window.lansaSample = () => ask('sample');
document.addEventListener('click', (e) => {
  const link = (e.target as Element)?.closest?.('a[href]');
  const href = link?.getAttribute('href') || '';
  if (/^(tel:|mailto:|https:\/\/wa\.me\/)/i.test(href)) {
    e.preventDefault();
    void ask('openContact', { href }).catch(() => {});
  }
});

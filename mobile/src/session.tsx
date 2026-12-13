import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, AccessibilityInfo, Platform } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Haptics from 'expo-haptics';
import { workflowIsActive } from './client';
import type { Job, Organization, Person, Repository, Thread } from './model';

export type Routes = {
  Workspace: undefined;
  Feed: { compose?: boolean };
  Activity: undefined;
  EditProfile: { person: Person };
  OwnProfile: undefined;
  JobList: undefined;
  HiringJobs: undefined;
  Messages: undefined;
  ManageVacancy: { job?: Job };
  HiringMetrics: undefined;
  Vacancy: { job: Job };
  Person: { person: Person };
  Saved: undefined;
  Applicants: { job: Job };
  Conversation: { thread: Thread };
  Card: undefined;
  Menu: undefined;
  Account: undefined;
};
export const useNav = () => useNavigation<NativeStackNavigationProp<Routes>>();
interface Workspace {
  repo: Repository;
  revision: number;
  invalidate: () => void;
  switchRole: () => void;
  changeOrg: (org: Organization) => void;
  leave: () => Promise<void>;
  restart: () => void;
  returnEvent: (page?: 'events' | 'contacts') => void;
}
export const WorkspaceContext = createContext<Workspace | null>(null);
export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error('Workspace is unavailable.');
  return value;
}
export const reason = (err: unknown) =>
  err instanceof Error ? err.message : 'LANSA could not complete this action. Try again.';
export function tap(success = false) {
  if (Platform.OS !== 'web')
    void (
      success
        ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        : Haptics.selectionAsync()
    ).catch(() => {});
}
export function useMotion() {
  const [reduce, set] = useState(false);
  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((v) => {
      if (active) set(v);
    });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', set);
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  return !reduce;
}
export function useResource<T>(load: (repo: Repository) => Promise<T>, key = '') {
  const { repo, revision } = useWorkspace();
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const loader = useRef(load),
    sequence = useRef(0),
    active = useRef(false);
  loader.current = load;
  const reload = useCallback(async () => {
    if (!repo.isDemo && workflowIsActive()) return;
    const token = ++sequence.current;
    try {
      const value = await loader.current(repo);
      if (active.current && token === sequence.current) {
        setData(value);
        setError('');
      }
    } catch (e) {
      if (active.current && token === sequence.current) setError(reason(e));
    } finally {
      if (active.current && token === sequence.current) setLoading(false);
    }
  }, [repo, key]);
  useFocusEffect(
    useCallback(() => {
      active.current = true;
      void reload();
      const foreground = AppState.addEventListener('change', (s) => {
        if (s === 'active') void reload();
      });
      const timer = repo.isDemo
        ? undefined
        : setInterval(() => {
            if (
              AppState.currentState === 'active' ||
              (Platform.OS === 'web' &&
                typeof document !== 'undefined' &&
                document.visibilityState === 'visible')
            )
              void reload();
          }, 20000);
      return () => {
        active.current = false;
        sequence.current++;
        foreground.remove();
        clearInterval(timer);
      };
    }, [reload, revision]),
  );
  return { data, error, loading, reload };
}

export function useAction() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const lock = useRef(false),
    mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  async function run(task: () => Promise<void>) {
    if (lock.current) return false;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await task();
      return true;
    } catch (e) {
      if (mounted.current) setError(reason(e));
      return false;
    } finally {
      lock.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  return { busy, error, run, clearError: () => setError('') };
}

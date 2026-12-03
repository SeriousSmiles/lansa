import willemstad from '@/assets/photos/auth-willemstad-walk.webp';
import desk from '@/assets/landing/action/desk-resume.webp';
import community from '@/assets/landing/action/interview-table.webp';
import type { VisualKey } from './eventModel';

export const EVENT_VISUALS: { key: VisualKey; label: string; src: string | null }[] = [
  { key: 'willemstad', label: 'Willemstad street', src: willemstad },
  { key: 'community', label: 'People at the table', src: community },
  { key: 'desk', label: 'Desk and notes', src: desk },
  { key: 'plain', label: 'Plain navy', src: null },
];
export const visualSrc = (k: string) => EVENT_VISUALS.find((v) => v.key === k)?.src ?? null;

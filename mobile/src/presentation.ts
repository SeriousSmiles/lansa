// The downloadable, self-contained rehearsal has no live account entry points.
export const presentationOnly =
  (
    globalThis as typeof globalThis & {
      __LANSA_REHEARSAL_ONLY__?: boolean;
    }
  ).__LANSA_REHEARSAL_ONLY__ === true;

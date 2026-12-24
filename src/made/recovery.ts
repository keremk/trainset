import { keep, type Kept } from '../project/store.ts';

// Unexpected renderer failures can leave the tab before it can even answer a
// check. On restart try the previous scenery once, then just show the track.
export function recovery(kept: Kept) {
  const { id, working } = kept;
  const { revision, files } = kept.draft!;
  const track = kept.draft!.track!.revision;
  const key = 'layoutyard.start.' + id;
  let failures = 0;
  try {
    const [last, count] = (sessionStorage.getItem(key) ?? '').split('/').map(Number);
    if (last === revision) failures = count;
  } catch { /* The railway can run without session storage. */ }
  const previous = working?.track === track && working.revision < revision ? working.files : undefined;
  return {
    skip: failures > 0,
    previous: failures < 2 ? previous : undefined,
    retry() {
      if (failures >= 2 || (failures && !previous)) return false;
      try {
        sessionStorage.setItem(key, revision + '/' + (failures + 1));
      } catch {
        return false;
      }
      location.reload();
      return true;
    },
    ready() {
      try {
        sessionStorage.removeItem(key);
      } catch { /* Private mode. */ }
      if (!kept.key || working?.revision === revision) return;
      void keep({ id, working: { track, revision, files } }, { create: false }).catch(console.warn);
    },
  };
}

export type Recovery = ReturnType<typeof recovery>;

// The owner's layouts are kept in this browser: copies of starters, and those made with an AI model. Accounts can replace this file later.
import type { Measured } from '../catalog/owners.ts';
import type { Copied } from './copies.ts';
import { saveName, type Draft } from './draft.ts';

export const copyId = () => 'copy-' + [...crypto.getRandomValues(new Uint8Array(16))].map((n) => n.toString(16).padStart(2, '0')).join('');

export interface Kept {
  id: string;
  // Made with an AI model or imported
  draft?: Draft;
  // The owner's name for a draft, and the one it had. It goes when the AI app finds a new name.
  named?: { title: string; instead: string };
  // Or the owner's own copy of a layout that comes with the app
  copy?: Copied;
  // Scenery that reached a frame on this track, even while the next draft is unfinished.
  working?: { track: number; revision: number; files: Draft['files'] };
  // Lets this browser follow the draft while a design tool works on it
  key?: string;
  saved: number;
  // The owner's own drawing, to compare with the track
  sketch?: string;
  // Small pictures for the start page, made from the finished scene
  pictures?: { window: string; table: string; top: string; revision: number; shows?: number };
  // What the catalog of the other layouts says about the models of this one
  models?: Measured;
  // No layout, but a model that the owner made with an AI app on the paint bench, with its files
  shop?: Shop;
}
export interface Shop {
  title: string;
  by?: string;
  files: Record<string, string>;
  // Only for a painted model that stands in the catalog under its own name
  hidden?: boolean;
}
export const titled = (draft: Draft, named: Kept['named']) => (named && draft.title === named.instead ? { ...draft, title: named.title } : draft);
// Only scenery that worked on this same approved track can stand in for the latest draft.
export function previousScenery({ draft, working }: Pick<Kept, 'draft' | 'working'>) {
  if (draft?.track && draft.track.revision === draft.approved && working?.track === draft.track.revision &&
      Number.isSafeInteger(working.revision) && working.revision > 0 && working.revision < draft.revision) return working;
}

const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('layoutyard', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('layouts', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(Error('Close other Layout Yard tabs, then reload.'));
  });
async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>) {
  const database = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction('layouts', mode);
      const request = work(transaction.objectStore('layouts'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error ?? Error('Unable to save this layout.'));
    });
  } finally {
    database.close();
  }
}
export const load = (id: string) => run<Kept | undefined>('readonly', (store) => store.get(id));
export async function everything() {
  try {
    const all = await run<Kept[]>('readonly', (store) => store.getAll());
    return all.sort((a, b) => b.saved - a.saved);
  } catch {
    // Private windows can refuse storage. The starters still work.
    return [];
  }
}
export const list = async () => (await everything()).filter((kept) => !kept.shop);
// A picture, a sketch, and a draft with new sounds can arrive from different tabs. Merge each
// change with the latest copy inside one transaction. A late save can't revive a deleted layout.
export async function keep({ id, ...change }: Omit<Kept, 'saved'>, { create = true } = {}) {
  await run<Kept | undefined>('readwrite', (store) => {
    const request = store.get(id);
    request.onsuccess = () => {
      let current: Kept | undefined = request.result;
      if (!current && !create) return;
      // Older versions imported a file under its online ID. If the real
      // link arrives later, keep that offline copy independent too.
      if (change.key && change.draft && current?.draft && !current.key) {
        const copy = copyId();
        for (const suffix of ['', '.base', '.models']) {
          const value = localStorage.getItem(saveName(id) + suffix);
          if (value) localStorage.setItem(saveName(copy) + suffix, value);
        }
        store.put({ ...current, id: copy, draft: { ...current.draft, id: copy } });
        current = undefined;
      }
      if (change.draft && current?.draft && change.draft.revision < current.draft.revision) return;
      if (change.draft) change.draft = titled(change.draft, change.named ?? current?.named);
      if (change.pictures && current?.pictures && change.pictures.revision < current.pictures.revision) return;
      if (change.working) {
        if (current?.draft?.revision !== change.working.revision) return;
        // Share the same file objects until a new draft arrives.
        store.put({ ...current, working: { ...change.working, files: current.draft.files } });
      } else store.put({ ...current, id, ...change, saved: (change.models || change.copy) && current ? current.saved : Date.now() });
    };
    return request;
  });
  if (create) persist();
}
// Ask the browser not to clear these layouts when space runs low.
const persist = () => {
  try {
    void navigator.storage?.persist?.().catch(() => {});
  } catch {
    // The transaction has already succeeded, even if persistence isn't available.
  }
};
// A layout from a file, under a new ID
export async function add(kept: Omit<Kept, 'saved'>) {
  await run('readwrite', (store) => store.put({ ...kept, saved: Date.now() }));
  persist();
}
// Only clear the failed connection. Another tab may already have saved a valid one.
export async function forgetKey(id: string, key: string) {
  await run('readwrite', (store) => {
    const request = store.get(id);
    request.onsuccess = () => {
      const current: Kept | undefined = request.result;
      if (current?.key !== key) return;
      if (!current.draft) store.delete(id);
      else {
        delete current.key;
        store.put(current);
      }
    };
    return request;
  });
}

// A deleted railway must also close in tabs that could still save edits to it.
const removals = () => typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel('layoutyard.removed');
export function watchRemoval(id: string) {
  const channel = removals();
  if (channel) channel.onmessage = ({ data }) => {
    if (data === id) location.replace(location.pathname);
  };
  window.addEventListener('pageshow', async ({ persisted }) => {
    if (persisted && !(await load(id))) location.replace(location.pathname);
  });
}
export async function remove(id: string) {
  await run('readwrite', (store) => store.delete(id));
  try {
    for (const suffix of ['', '.base', '.models']) localStorage.removeItem(saveName(id) + suffix);
  } catch {
    /* private mode */
  }
  const channel = removals();
  channel?.postMessage(id);
  channel?.close();
}

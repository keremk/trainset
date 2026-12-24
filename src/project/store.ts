// Layouts made with an AI model are kept in this browser. Accounts can replace this file later.
import { readDraft, saveName, type Draft } from './draft.ts';
import { encodedLimit, slots } from './sounds.ts';

const copyId = () => 'copy-' + [...crypto.getRandomValues(new Uint8Array(16))].map((n) => n.toString(16).padStart(2, '0')).join('');

export interface Kept {
  id: string;
  draft?: Draft;
  // Scenery that reached a frame on this track, even while the next draft is unfinished.
  working?: { track: number; revision: number; files: Draft['files'] };
  // Lets this browser follow the draft while a design tool works on it
  key?: string;
  saved: number;
  // The owner's own drawing, to compare with the track
  sketch?: string;
  // Small pictures for the start page, made from the finished scene
  pictures?: { window: string; table: string; top: string; revision: number };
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
export async function list() {
  try {
    const all = await run<Kept[]>('readonly', (store) => store.getAll());
    return all.sort((a, b) => b.saved - a.saved);
  } catch {
    // Private windows can refuse storage. The starters still work.
    return [];
  }
}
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
        for (const suffix of ['', '.base']) {
          const value = localStorage.getItem(saveName(id) + suffix);
          if (value) localStorage.setItem(saveName(copy) + suffix, value);
        }
        store.put({ ...current, id: copy, draft: { ...current.draft, id: copy } });
        current = undefined;
      }
      if (change.draft && current?.draft && change.draft.revision < current.draft.revision) return;
      if (change.pictures && current?.pictures && change.pictures.revision < current.pictures.revision) return;
      if (change.working) {
        if (current?.draft?.revision !== change.working.revision) return;
        // Share the same file objects until a new draft arrives.
        store.put({ ...current, working: { ...change.working, files: current.draft.files } });
      } else store.put({ ...current, id, ...change, saved: Date.now() });
    };
    return request;
  });
  // Ask the browser not to clear these layouts when space runs low.
  if (create) void navigator.storage?.persist?.().catch(() => {});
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
    localStorage.removeItem(saveName(id));
    localStorage.removeItem(saveName(id) + '.base');
  } catch {
    /* private mode */
  }
  const channel = removals();
  channel?.postMessage(id);
  channel?.close();
}

// ---- One file that holds everything, for a backup or another computer
export function download(draft: Draft) {
  let arrangement: string | null = null;
  try {
    // The train and scenery the owner changed in Build
    arrangement = localStorage.getItem(saveName(draft.id));
  } catch {
    /* private mode */
  }
  const file = new Blob([JSON.stringify({ ...draft, ...(arrangement ? { arrangement } : {}) })], {
    type: 'application/json',
  });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = draft.id + '.layout.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
export async function openFile(file: File) {
  if (file.size > 12_000_000 + slots.length * encodedLimit) throw Error('This file is too large to be a layout.');
  let value: unknown;
  try {
    value = JSON.parse(await file.text());
  } catch {
    throw Error('This is not a Layout Yard layout.');
  }
  const { arrangement, ...rest } = (value ?? {}) as { arrangement?: unknown };
  const draft = readDraft(rest);
  // Even the first import on a new device must be independent of the original chat link.
  draft.id = copyId();
  try {
    await keep({ id: draft.id, draft });
  } catch {
    throw Error('This browser could not save the layout. Check available storage and try again.');
  }
  if (typeof arrangement === 'string' && arrangement.length < 2_000_000)
    try {
      localStorage.setItem(saveName(draft.id), arrangement);
    } catch {
      /* private mode */
    }
  return draft.id;
}

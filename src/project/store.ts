// Layouts made with an AI model are kept in this browser. Accounts can replace this file later.
import { readDraft, reserved, saveName, type Draft } from './draft.ts';

export interface Kept {
  id: string;
  draft?: Draft;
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
      transaction.onabort = transaction.onerror = () => reject(transaction.error ?? request.error);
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
export async function keep(layout: Omit<Kept, 'saved'>) {
  await run('readwrite', (store) => store.put({ ...layout, saved: Date.now() }));
  // Ask the browser not to clear these layouts when space runs low.
  void navigator.storage?.persist?.().catch(() => {});
}
export async function remove(id: string) {
  await run('readwrite', (store) => store.delete(id));
  try {
    localStorage.removeItem(saveName(id));
  } catch {
    /* private mode */
  }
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
  if (file.size > 12_000_000) throw Error('This file is too large to be a layout.');
  let value: unknown;
  try {
    value = JSON.parse(await file.text());
  } catch {
    throw Error('This is not a Layout Yard layout.');
  }
  const { arrangement, ...rest } = (value ?? {}) as { arrangement?: unknown };
  const draft = readDraft(rest);
  // A file never replaces a layout that is already here, or a starter. It becomes a copy.
  const [id, title] = [draft.id.slice(0, 58), draft.title];
  for (let n = 2; reserved(draft.id) || (await load(draft.id)); n++) Object.assign(draft, { id: id + '-' + n, title: title + ' ' + n });
  if (typeof arrangement === 'string' && arrangement.length < 2_000_000)
    try {
      localStorage.setItem(saveName(draft.id), arrangement);
    } catch {
      /* private mode */
    }
  await keep({ id: draft.id, draft });
  return draft.id;
}

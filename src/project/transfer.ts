// Export a layout as one zip file, and import it again in any browser. The file in the zip has
// everything the layout needs: track, scenery code with its motion, recordings, the owner's
// changes from Build and the pictures for the start page. What connects it to an AI app stays here.
import { isEarlier, readSave, readTable } from '../railway/layout.ts';
import { finishesFor } from '../catalog/creations.ts';
import { modelsName, portableNote, readNote } from '../catalog/layout-models.ts';
import { addShops, readShops, shopsIn, type ShopKept } from '../catalog/shop.ts';
import { readCopy, type Copied } from './copies.ts';
import { readDraft, readFiles, saveName, type Draft } from './draft.ts';
import { encodedLimit, slots } from './sounds.ts';
import { add, copyId, previousScenery, type Kept } from './store.ts';
import { isZip, unzip, zip } from './zip.ts';

const ending = '.layout.json';
const largest = 24_000_000 + slots.length * encodedLimit;

interface Extras extends Pick<Kept, 'pictures' | 'working'> {
  // What the owner changed in Build, and the version of the scenery it was changed from
  arrangement?: string;
  baseline?: string;
  // The models that the owner added to the layout from the catalog, or took away
  models?: string;
  // The models that the owner made for it with an AI app on the paint bench
  shops?: ShopKept[];
}
export type Exported = Pick<Kept, 'id' | 'pictures' | 'working' | 'draft' | 'copy'>;
// A copy of a starter has its own kind of file. Its models come with the app.
const copyFormat = 'layoutyard/copy@1';

export function pack({ id, draft, copy, pictures, working }: Exported, storage?: Pick<Storage, 'getItem'>, shops?: ShopKept[]) {
  const save = saveName(id), note = readNote(storage?.getItem(modelsName(save)));
  const extras: Extras = {
    pictures,
    // The last scenery that worked, if the newest doesn't
    working: previousScenery({ draft, working }),
    arrangement: storage?.getItem(save) ?? undefined,
    baseline: storage?.getItem(save + '.base') ?? undefined,
    models: storage && portableNote(note, finishesFor(storage, id, note.added)),
    ...(shops?.length ? { shops } : {}),
  };
  return zip(nameOf((draft ?? copy)!) + ending, JSON.stringify({ ...(draft ?? { format: copyFormat, ...copy }), ...extras }));
}
// Letters of any language, but nothing that a file system could object to
export const nameOf = ({ title }: Pick<Draft, 'title'>) =>
  title.replace(/[^\p{L}\p{M}\p{N}-]+/gu, ' ').trim() || 'Layout';

// Chrome and Edge ask for a folder and start in Downloads. Safari and Firefox can't, so there the
// file goes where the browser puts every download.
type SavePicker = (options: {
  suggestedName: string;
  startIn: 'downloads';
  types: { description: string; accept: Record<string, string[]> }[];
}) => Promise<FileSystemFileHandle>;

// The name of the new file, or nothing if the owner changed their mind
export async function exportLayout(layout: Exported) {
  let storage: Storage | undefined;
  try {
    storage = localStorage;
  } catch {
    /* private mode */
  }
  const save = saveName(layout.id),
    note = readNote(storage?.getItem(modelsName(save))),
    shops = await shopsIn(
      storage?.getItem(save) ?? undefined,
      storage?.getItem(save + '.base') ?? undefined,
      JSON.stringify([note.added.map((name) => name + '/'), storage ? finishesFor(storage, layout.id, note.added) : []]),
    );
  const file = await pack(layout, storage, shops),
    name = nameOf((layout.draft ?? layout.copy)!) + '.zip';
  const page = window as { showSaveFilePicker?: SavePicker };
  let handle: FileSystemFileHandle | undefined;
  try {
    handle = await page.showSaveFilePicker?.({
      suggestedName: name,
      startIn: 'downloads',
      types: [{ description: 'Zip file', accept: { 'application/zip': ['.zip'] } }],
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') return;
    // Not allowed here, for example in a frame. Download it instead.
  }
  if (handle) {
    const target = await handle.createWritable();
    await target.write(file);
    await target.close();
    return handle.name;
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  return name;
}

// The zip, or the file that was in it: Safari unpacks a zip after downloading it.
export async function unwrap(data: Uint8Array<ArrayBuffer>): Promise<unknown> {
  const text = isZip(data) ? await unzip(data, ending, largest) : new TextDecoder().decode(data);
  if (text === undefined) throw Error('There is no layout in this zip file.');
  try {
    return JSON.parse(text);
  } catch {
    throw Error('This is not a Layout Yard layout.');
  }
}

// Pictures can always be taken again. Check the dimensions before asking a browser to
// decode one, including the PNGs from browsers whose canvases can't write WebP.
function picture(value: unknown) {
  if (typeof value !== 'string' || value.length > 6_000_000 ||
      !/^data:image\/(webp|png);base64,[A-Za-z\d+/]+={0,2}$/.test(value)) return false;
  const start = value.indexOf(',') + 1;
  const header = atob(value.slice(start, start + 48));
  const view = new DataView(Uint8Array.from(header, (c) => c.charCodeAt(0)).buffer);
  const fits = (w: number, h: number) => w > 0 && h > 0 && w * h <= 8_000_000 && Math.max(w, h) <= 8192;
  if (value.startsWith('data:image/png;'))
    return header.startsWith('\x89PNG\r\n\x1a\n') && header.slice(12, 16) === 'IHDR' && fits(view.getUint32(16), view.getUint32(20));
  if (!header.startsWith('RIFF') || header.slice(8, 12) !== 'WEBP') return false;
  switch (header.slice(12, 16)) {
    case 'VP8 ':
      return header.slice(23, 26) === '\x9d\x01\x2a' && fits(view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff);
    case 'VP8L': {
      const bits = view.getUint32(21, true);
      return view.getUint8(20) === 0x2f && fits(1 + (bits & 0x3fff), 1 + ((bits >>> 14) & 0x3fff));
    }
    case 'VP8X': {
      const side = (i: number) => 1 + view.getUint16(i, true) + (view.getUint8(i + 2) << 16);
      return !(view.getUint8(20) & 2) && fits(side(24), side(27));
    }
    default:
      return false;
  }
}

function attempt<T>(read: () => T) {
  try {
    return read();
  } catch {
    return undefined;
  }
}
const text = (v: unknown) => (typeof v === 'string' && v.length < 2_000_000 ? v : undefined);

// Check everything that comes from a file. Without a valid extra, the layout still works.
export function readLayout(value: unknown): Extras & { draft?: Draft; copy?: Copied } {
  const { arrangement, baseline, models, pictures, working, shops, ...rest } = (value ?? {}) as Extras & { format?: string };
  const copy = rest.format === copyFormat ? readCopy(rest) : undefined,
    draft = copy ? undefined : readDraft(rest);
  const changes = attempt(() => {
    const raw = text(arrangement);
    if (!raw) return;
    const saved = readTable(copy ? readSave(raw, { set: copy.from }) : raw);
    // A file must never feed the one-time migration of this browser's own old paint.
    const paint = isEarlier(saved) && Array.isArray(saved.variants) ? saved.variants : [];
    if ('variants' in saved) saved.variants = [];
    return { arrangement: JSON.stringify(saved), paint };
  });
  return {
    ...(copy ? { copy } : { draft }),
    arrangement: changes?.arrangement,
    baseline: attempt(() => {
      const raw = text(baseline);
      if (!changes || !raw) return;
      readTable(raw, true);
      return raw;
    }),
    models: attempt(() => portableNote(readNote(text(models)), changes?.paint)),
    ...(shops ? { shops: attempt(() => readShops(shops)) } : {}),
    pictures: attempt(() => {
      if (!pictures) return;
      const { window, table, top, revision } = pictures;
      if (Number.isSafeInteger(revision) && revision >= 0 && (!draft || revision === draft.revision) &&
          [window, table, top].every(picture)) return { window, table, top, revision };
    }),
    working: attempt(() => {
      const previous = previousScenery({ draft, working });
      if (!previous) return;
      const { track, revision, files } = previous;
      return { track, revision, files: readFiles(files) };
    }),
  };
}

export async function importLayout(file: File) {
  if (file.size > largest) throw Error('This file is too large to be a layout.');
  const { draft, copy, arrangement, baseline, models, shops, ...extras } = readLayout(await unwrap(new Uint8Array(await file.arrayBuffer())));
  if (extras.pictures && typeof createImageBitmap === 'function') {
    const { window, table, top } = extras.pictures;
    try {
      for (const url of [window, table, top]) {
        const bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0));
        (await createImageBitmap(new Blob([bytes]))).close();
      }
    } catch {
      delete extras.pictures;
    }
  }
  // Even the first import on a new device must be independent of the original chat link.
  const id = copyId(), save = saveName(id);
  if (draft) draft.id = id;
  // Publish the new layout last. If either store is full, undo only this import's writes.
  const written: string[] = [];
  const write = (key: string, value?: string) => {
    if (!value) return;
    localStorage.setItem(key, value);
    written.push(key);
  };
  try {
    if (shops) await addShops(shops);
    write(save + '.base', baseline);
    write(save, arrangement);
    write(modelsName(save), models);
    await add({ id, ...(copy ? { copy } : { draft }), ...extras });
  } catch (cause) {
    for (const key of written) attempt(() => localStorage.removeItem(key));
    throw Error('This browser couldn’t save the layout. Free some space and try again. Your file is unchanged.', { cause });
  }
  return { id, draft };
}

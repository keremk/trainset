// Export a layout as one zip file, and import it again in any browser. The file in the zip has
// everything the layout needs: track, scenery code with its motion, recordings, the owner's
// changes from Build and the pictures for the start page. What connects it to an AI app stays here.
import { modelsName, readNote } from '../catalog/layout-models.ts';
import { readCopy, type Copied } from './copies.ts';
import { readDraft, saveName, type Draft } from './draft.ts';
import { encodedLimit, slots } from './sounds.ts';
import { add, copyId, type Kept } from './store.ts';
import { isZip, unzip, zip } from './zip.ts';

const ending = '.layout.json';
const largest = 24_000_000 + slots.length * encodedLimit;

interface Extras extends Pick<Kept, 'pictures' | 'working'> {
  // What the owner changed in Build, and the version of the scenery it was changed from
  arrangement?: string;
  baseline?: string;
  // The models that the owner added to the layout from the catalog, or took away
  models?: string;
}
export type Exported = Pick<Kept, 'id' | 'pictures' | 'working' | 'draft' | 'copy'>;
// A copy of a starter has its own kind of file. Its models come with the app.
const copyFormat = 'layoutyard/copy@1';

export function pack({ id, draft, copy, pictures, working }: Exported, storage?: Pick<Storage, 'getItem'>) {
  const extras: Extras = {
    pictures,
    // The last scenery that worked, if the newest doesn't
    working: working?.revision === draft?.revision ? undefined : working,
    arrangement: storage?.getItem(saveName(id)) ?? undefined,
    baseline: storage?.getItem(saveName(id) + '.base') ?? undefined,
    models: storage?.getItem(modelsName(saveName(id))) ?? undefined,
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
  const file = await pack(layout, storage),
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

const picture = /^data:image\/(webp|png);base64,[A-Za-z\d+/]+={0,2}$/;
// Check everything that comes from a file. Without a valid extra, the layout still works.
export function readLayout(value: unknown): Extras & { draft?: Draft; copy?: Copied } {
  const { arrangement, baseline, models, pictures, working, ...rest } = (value ?? {}) as Extras & { format?: string };
  const copy = rest.format === copyFormat ? readCopy(rest) : undefined,
    draft = copy ? undefined : readDraft(rest);
  const text = (v: unknown) => (typeof v === 'string' && v.length < 2_000_000 ? v : undefined);
  const attempt = <T>(read: () => T) => {
    try {
      return read();
    } catch {
      return undefined;
    }
  };
  const changes = text(arrangement);
  return {
    ...(copy ? { copy } : { draft }),
    arrangement: changes,
    baseline: attempt(() => {
      const { scenery } = JSON.parse(text(baseline)!) as { scenery: { id: unknown }[] };
      return changes && scenery.every(({ id }) => /^[a-z]+-[1-9]\d{0,14}$/.test(String(id))) ? baseline : undefined;
    }),
    models: text(models) && JSON.stringify(readNote(models)),
    pictures: attempt(() => {
      const { window, table, top, revision } = pictures!;
      return Number.isInteger(revision) && [window, table, top].every((p) => picture.test(p))
        ? { window, table, top, revision }
        : undefined;
    }),
    working: attempt(() => {
      const { track, revision, files } = working!;
      return Number.isInteger(track) && Number.isInteger(revision)
        ? { track, revision, files: readDraft({ ...rest, files }).files }
        : undefined;
    }),
  };
}

export async function importLayout(file: File) {
  if (file.size > largest) throw Error('This file is too large to be a layout.');
  const { draft, copy, arrangement, baseline, models, ...extras } = readLayout(await unwrap(new Uint8Array(await file.arrayBuffer())));
  // Even the first import on a new device must be independent of the original chat link.
  const id = copyId();
  if (draft) draft.id = id;
  try {
    await add({ id, ...(copy ? { copy } : { draft }), ...extras });
  } catch {
    throw Error('This browser could not save the layout. Check available storage and try again.');
  }
  try {
    if (baseline) localStorage.setItem(saveName(id) + '.base', baseline);
    if (arrangement) localStorage.setItem(saveName(id), arrangement);
    if (models) localStorage.setItem(modelsName(saveName(id)), models);
  } catch {
    /* private mode */
  }
  return { id, draft };
}

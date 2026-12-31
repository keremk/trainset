// Models from the layouts that the owner made with an AI app, for use in every other layout.
// They stay in this browser, next to the layout they belong to.
import type { ModelInfo } from '../box/wire.ts';
import type { Draft } from '../project/draft.ts';
import { everything, keep, load, previousScenery, type Kept } from '../project/store.ts';
import { enlist } from '../railway/catalog.ts';
import { validName } from './info.ts';
import { ownerFiles, ownerSets } from './sets.ts';
import { enlistShops } from './shop.ts';

export interface Measured {
  // The version of the files that this describes
  revision: number;
  facts: Record<string, ModelInfo>;
}
// The version that last worked, or the one the owner has agreed to
function source({ draft, working }: Kept): { revision: number; files: Draft['files'] } | undefined {
  if (draft?.track && draft.approved === draft.track.revision) return previousScenery({ draft, working }) ?? draft;
}
const texts = (files: Draft['files']) => Object.fromEntries(Object.entries(files).map(([name, { text }]) => [name, text]));
const modelsIn = (files: Draft['files']) => Object.keys(files).filter((name) => name.startsWith('models/'));

function add({ id, draft }: Kept, { facts, revision }: Measured, files: Draft['files']) {
  let any = false;
  for (const [name, info] of Object.entries(facts))
    try {
      // A newer layout revision can be just a whistle or a title change. Keep unchanged
      // models available while opening other saves, before the background measurement.
      const file = files['models/' + name + '.js'];
      if (!validName.test(name) || !file || file.revision > revision) continue;
      enlist(id + '/' + name, info, 'Made for ' + draft!.title);
      any = true;
    } catch (e) {
      console.warn('Left out ' + name, e);
    }
  if (any) ownerSets.set(id, draft!.title);
}

// Everything that is already known, before the page reads a save. A layout that was changed since,
// or never measured, follows later: call the function that comes back.
export async function enlistOwners(open?: string): Promise<(changed: () => void) => Promise<void>> {
  const late: string[] = [];
  const all = await everything();
  enlistShops(all);
  for (const kept of all) {
    const { id } = kept,
      from = source(kept);
    if (id === open || !kept.draft || !from || !modelsIn(from.files).length) continue;
    ownerFiles.set(id, async () => {
      const now = await load(id),
        files = now && source(now)?.files;
      return files ? texts(files) : {};
    });
    if (kept.models && kept.models.revision <= from.revision) add(kept, kept.models, from.files);
    if (kept.models?.revision !== from.revision) late.push(id);
  }
  return async (changed) => {
    for (const id of late) {
      const kept = await load(id),
        from = kept && source(kept);
      if (!from) continue;
      const models = await measure(from.files);
      if (!models) continue;
      const measured = { revision: from.revision, facts: models };
      await keep({ id, models: measured }, { create: false }).catch(console.warn);
      add(kept, measured, from.files);
      changed();
    }
  };
}

async function measure(files: Draft['files']) {
  const [{ build }, { projects }] = await Promise.all([import('../made/box.ts'), import('../railway/projects.ts')]);
  const { 'landscape.js': _, ...models } = texts(files);
  const outcome = await build({ plan: projects.kyoto.track as never, places: [], files: models, unchecked: true });
  if ('error' in outcome) return console.warn('Could not measure the models of a layout: ' + outcome.error);
  return Object.fromEntries(Object.entries(outcome.pack.models).map(([name, { info }]) => [name, info]));
}

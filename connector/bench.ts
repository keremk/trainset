// What an AI app reads about the models that the owner sent from Build with Ask AI.
import type { Bench, Thing } from '../src/project/bench.ts';

const parts = (t: Thing) => t.parts.map((p) => `${p.id} “${p.label}” ${p.color}${p.sheen ? ' ' + p.sheen : ''}`).join(', ');
const worn = (t: Thing) =>
  (t.story ? `story ${t.story}, age ${t.age ?? 0}` : '') +
  (t.layers ? (t.story ? ' with ' : 'layers ') + Object.entries(t.layers).map(([name, n]) => name + ' ' + n).join(', ') : t.story ? '' : 'clean');
const one = (t: Thing) => ({
  id: t.id,
  name: t.name,
  parts: parts(t),
  ...(t.number === undefined ? {} : { number: t.number }),
  weathering: worn(t),
  ...(t.at ? { at: t.at } : {}),
  ...(t.train ? { train: t.train } : {}),
});
// Many models on one line each. Those of a kind share what they have in common.
function many(things: Thing[]) {
  const groups = new Map<string, Thing[]>();
  for (const t of things) groups.set(t.kind + '\n' + t.model, [...(groups.get(t.kind + '\n' + t.model) ?? []), t]);
  return [...groups.values()].map((all) => ({
    name: all[0].name,
    kind: all[0].kind,
    copies: all.map((t) => `${t.id}: ${parts(t)}; ${worn(t)}${t.number ? '; number ' + t.number : ''}${t.train ? '; ' + t.train : ''}${t.at ? '; at ' + t.at.join(', ') : ''}`),
  }));
}
const subject = { model: 'one model on the paint bench', train: 'one train', table: 'everything on the table' };

export function brief({ scope, layout, place, era, things, weathering, file, settled }: Bench, revision: number) {
  return {
    from: `The owner’s Build view in Layout Yard: ${subject[scope]}${scope === 'model' ? ', ' + things[0]?.name : ''}`,
    layout: [layout, place, era].filter(Boolean).join(', '),
    models: scope === 'model' ? things.map(one) : many(things),
    weathering,
    ...(file ? { file: `${file} is this model. Its code and what it imports are in the project.` } : {}),
    ...(settled ? { owner: `The owner has answered your changes up to revision ${settled.revision}: ${settled.as}.` + (revision > settled.revision ? ' Later ones still wait for them.' : '') } : {}),
  };
}
export const nextFor = ({ scope, file }: Bench) =>
  [
    'Read the guide topic "bench" now. Then do what the owner asks in this conversation.',
    'Colors, sheen, weathering and numbers go through paint_models.',
    scope === 'model'
      ? file
        ? `To change its shape, read ${file} with get_status and detail, and change it with write_scenery.`
        : 'Its shape is part of the app and can’t change. If the owner wants another shape, write a new model in its style with write_scenery.'
      : 'If the owner wishes for a model that isn’t there yet, write it with write_scenery.',
    'Everything you do appears in front of the owner, and they decide there whether to keep it. There is no track, no proposal and no approval to ask for.',
  ].join(' ');

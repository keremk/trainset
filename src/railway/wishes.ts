// Between the paint bench and an AI app: tell it how a model is painted, and paint what it asks for.
// It gets nothing else than what the bench has, so everything it did can still be changed there.
import type { Handover, Thing, Weathering, Wish } from '../project/bench.ts';
import { catalog, isVehicle, listed, type ModelId } from './catalog.ts';
import { coatsFor, coatsOf, paintColor, partsFor, repaint, seedOf, seeds, sheens, validFinish, weathered, type Coat, type Sheen } from './finish.ts';
import { original, type Copy, type Item } from './layout.ts';
import { defaultAge, layered, ownLayers, storiesFor, storyOf, tell } from './stories.ts';

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
// Models from files have no plate for a number.
export const hasPlate = (model: ModelId) => isVehicle(model) && !listed.has(model);

export function thingOf(item: Item, id: string, name: string, at?: [number, number], train?: string): Thing {
  const { wear } = item,
    layers = coatsOf(item);
  return {
    id,
    name,
    model: item.model,
    kind: catalog[item.model].kind,
    parts: partsFor(item).map((part) => {
      const sheen = item.paints?.[part.id]?.sheen;
      return { id: part.id, label: part.label, color: hex(paintColor(item, part)), ...(sheen ? { sheen } : {}) };
    }),
    ...(hasPlate(item.model) ? { number: item.number } : {}),
    ...(wear?.story ? { story: wear.story } : {}),
    ...(wear?.age !== undefined ? { age: wear.age } : {}),
    ...(Object.keys(layers).length ? { layers: layers as Record<string, number> } : {}),
    ...(at ? { at: [Math.round(at[0] * 10) / 10, Math.round(at[1] * 10) / 10] } : {}),
    ...(train ? { train } : {}),
  };
}
// The stories and layers for every kind of model among these
export function weatheringFor(models: Iterable<ModelId>): Handover['weathering'] {
  const result: Record<string, Weathering> = {};
  for (const model of models)
    result[catalog[model].kind] ??= {
      stories: storiesFor(model).map(({ name, about }) => ({ name, about })),
      layers: coatsFor(model),
    };
  return result;
}

// The model after one wish. Whatever it can't have is left out.
export function grant<I extends Item>(item: I, wish: Omit<Wish, 'ids'>): I {
  let next = item;
  for (const { part: id, color, sheen } of wish.paints ?? []) {
    const part = partsFor(next).find((p) => p.id === id);
    if (!part) continue;
    next = repaint(next, part, {
      ...(color === undefined ? {} : { color: parseInt(color.slice(1), 16) }),
      ...(sheen === undefined || id === 'skin' ? {} : { sheen: sheens.find((s): s is Sheen => s === sheen) }),
    });
  }
  const { story: name, age, layers } = wish;
  if (name === 'Clean') next = weathered(next);
  else if (name !== undefined || age !== undefined) {
    const { wear } = next,
      story = storyOf(next.model, name ?? wear?.story) ?? (name === undefined ? storiesFor(next.model)[0] : undefined),
      // Another story starts again. Another age keeps the layers that were set by hand.
      own = name === undefined || name === wear?.story ? ownLayers(next) : {};
    if (story) next = weathered(next, tell(story, age ?? wear?.age ?? defaultAge, own, wear?.seed));
  }
  for (const [layer, n] of Object.entries(layers ?? {}))
    if ((coatsFor(next.model) as string[]).includes(layer)) next = weathered(next, layered(next, layer as Coat, n));
  if (wish.number !== undefined && hasPlate(next.model)) next = { ...next, number: wish.number };
  if (wish.stains && next.wear) next = { ...next, wear: { ...next.wear, seed: (seedOf(next as Item & Partial<Copy>) + 31) % seeds } };
  return validFinish(next) ? next : item;
}

// The paint of one model on another shape of it: colors by part, and the weather that suits both
export function sameCoat(from: Item, to: Item): Item {
  let next = { ...to };
  // As it left the factory: "Body" has the color of the copy itself.
  const before = partsFor({ ...from, color: original(from.model).color }),
    after = partsFor(to);
  for (const part of after) {
    const old = before.find((p) => p.id === part.id && (p.label === part.label || p.id === 'body'));
    if (!old) continue;
    const color = paintColor(from, old),
      sheen = from.paints?.[old.id]?.sheen;
    // Only what the owner has painted. The new shape may have other colors of its own.
    if (color !== old.color || sheen) next = repaint(next, part, { ...(color !== old.color ? { color } : {}), ...(sheen ? { sheen } : {}) });
  }
  if (hasPlate(to.model) && hasPlate(from.model)) next.number = from.number;
  const known = coatsFor(to.model) as string[];
  if (from.wear) {
    const layers = Object.fromEntries(Object.entries(from.wear.coats).filter(([name]) => known.includes(name)));
    next = weathered(next, { ...from.wear, coats: layers });
  } else if (from.weather) next = { ...next, weather: from.weather, ...(from.patina ? { patina: from.patina } : {}) };
  return validFinish(next) ? next : to;
}

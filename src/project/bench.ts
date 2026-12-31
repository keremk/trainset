// What the owner hands to an AI app from Build: one model from the paint bench, a train or everything on
// the table. The AI app answers with strokes of paint, which are the same colors, stories and layers
// that the bench has, or with the files of a model. The page and the connector both read this format.
// Nothing in here touches the page.
export const scopes = ['model', 'train', 'table'] as const;
export type Scope = (typeof scopes)[number];
export interface ThingPart {
  id: string;
  label: string;
  color: string;
  sheen?: string;
}
// One model as it is painted now
export interface Thing {
  // Its id on the table. "model" stands for one that isn't on the table.
  id: string;
  name: string;
  model: string;
  kind: string;
  parts: ThingPart[];
  // Only for models with a number plate
  number?: string;
  story?: string;
  age?: number;
  layers?: Record<string, number>;
  // Where it stands on the table, in scene metres from the middle
  at?: [number, number];
  // The name of its train and its place there, from 1 at the engine
  train?: string;
}
// What a kind of model can get
export interface Weathering {
  stories: { name: string; about: string }[];
  layers: string[];
}
// One change of paint and weather for some of the models. What it doesn't name stays as it is.
export interface Wish {
  ids: string[];
  paints?: { part: string; color?: string; sheen?: string }[];
  story?: string;
  age?: number;
  layers?: Record<string, number>;
  number?: string;
  stains?: boolean;
}
export type Stroke = Wish & { revision: number };
export interface Bench {
  scope: Scope;
  // The layout that it comes from
  layout: string;
  place?: string;
  era?: string;
  things: Thing[];
  weathering: Record<string, Weathering>;
  // The file of the model, if it comes as one. The others are part of the app and can only be painted.
  file?: string;
  strokes: Stroke[];
  // The AI app has used the one-time code.
  joined?: boolean;
  // What the owner did with the changes up to this revision
  settled?: { revision: number; as: Settled };
}
export const decisions = ['kept on this one', 'kept on all like it', 'saved as a new model', 'kept', 'discarded'] as const;
export type Settled = (typeof decisions)[number];
// What the page sends when it asks for a place to work together
export type Handover = Pick<Bench, 'scope' | 'layout' | 'place' | 'era' | 'things' | 'weathering' | 'file'>;

export const sheenNames = ['Matte', 'Satin', 'Gloss'];
export const benchLimits = { things: 600, strokes: 600, wishes: 80, body: 1_000_000 };
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const thingId = /^(model|[a-z]+-[1-9]\d{0,14})$/,
  hex = /^#[\da-f]{6}$/i,
  modelFile = /^models\/[a-z][a-z\d-]{0,39}\.js$/,
  word = /^[A-Za-z][\w -]{0,23}$/;
const bad = (): never => {
  throw Error('This is not something from the paint bench.');
};
// Names go into the page's markup and into the conversation.
const text = (v: unknown, most: number) =>
  typeof v === 'string' ? v.replace(/[<>"`\u0000-\u001f\u007f\u2028\u2029\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, most) : bad();
const maybe = (v: unknown, most: number) => (v === undefined ? undefined : text(v, most) || undefined);
const percent = (v: unknown, least = 0) => (Number.isInteger(v) && (v as number) >= least && (v as number) <= 100 ? (v as number) : bad());
const list = (v: unknown, most: number) => (Array.isArray(v) && v.length <= most ? (v as unknown[]) : bad());
const tidy = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

function readLayers(v: unknown, least = 0) {
  if (!isObject(v)) return bad();
  const all = Object.entries(v);
  if (all.length > 16) bad();
  return Object.fromEntries(all.map(([name, n]) => [word.test(name) ? name : bad(), percent(n, least)]));
}
function readPart(v: unknown): ThingPart {
  if (!isObject(v) || !hex.test(String(v.color)) || !word.test(String(v.id))) return bad();
  return tidy({ id: String(v.id), label: text(v.label, 40), color: String(v.color).toLowerCase(), sheen: sheenNames.find((s) => s === v.sheen) });
}
export function readThings(v: unknown): Thing[] {
  const seen = new Set<string>();
  return list(v, benchLimits.things).map((t) => {
    if (!isObject(t) || !thingId.test(String(t.id)) || seen.has(String(t.id))) return bad();
    seen.add(String(t.id));
    const at = Array.isArray(t.at) && t.at.length === 2 && t.at.every((n) => Number.isFinite(n) && Math.abs(n) < 2000) ? (t.at as [number, number]) : undefined;
    return tidy<Thing>({
      id: String(t.id),
      name: text(t.name, 60),
      model: text(t.model, 100),
      kind: text(t.kind, 24),
      parts: list(t.parts, 8).map(readPart),
      number: t.number === undefined ? undefined : text(t.number, 12),
      story: maybe(t.story, 24),
      age: t.age === undefined ? undefined : percent(t.age),
      layers: t.layers === undefined ? undefined : readLayers(t.layers),
      at,
      train: maybe(t.train, 60),
    });
  });
}
export function readHandover(v: unknown): Handover {
  if (!isObject(v) || !scopes.includes(v.scope as Scope) || !isObject(v.weathering)) return bad();
  const weathering = Object.entries(v.weathering).slice(0, 8).map(([kind, w]) => {
    if (!isObject(w)) return bad();
    return [
      text(kind, 24),
      {
        stories: list(w.stories, 12).map((s) => (isObject(s) ? { name: text(s.name, 24), about: text(s.about, 160) } : bad())),
        layers: list(w.layers, 16).map((l) => (word.test(String(l)) ? String(l) : bad())),
      },
    ] as const;
  });
  const file = v.file === undefined ? undefined : modelFile.test(String(v.file)) ? String(v.file) : bad();
  return tidy<Handover>({
    scope: v.scope as Scope,
    layout: text(v.layout, 80),
    place: maybe(v.place, 60),
    era: maybe(v.era, 60),
    things: readThings(v.things),
    weathering: Object.fromEntries(weathering),
    file,
  });
}
function readWish(v: unknown): Wish {
  if (!isObject(v)) return bad();
  return tidy<Wish>({
    ids: list(v.ids, benchLimits.things).map((id) => (id === 'all' || thingId.test(String(id)) ? String(id) : bad())),
    paints:
      v.paints === undefined
        ? undefined
        : list(v.paints, 12).map((p) => {
            if (!isObject(p) || !word.test(String(p.part)) || (p.color !== undefined && !hex.test(String(p.color)))) return bad();
            return tidy({ part: String(p.part), color: p.color === undefined ? undefined : String(p.color).toLowerCase(), sheen: maybe(p.sheen, 10) });
          }),
    story: maybe(v.story, 24),
    age: v.age === undefined ? undefined : percent(v.age),
    layers: v.layers === undefined ? undefined : readLayers(v.layers),
    number: v.number === undefined ? undefined : text(v.number, 12),
    stains: v.stains === true || undefined,
  });
}
// A bench from the connector, before the page uses it
export function readBench(v: unknown): Bench {
  if (!isObject(v)) return bad();
  const settled = isObject(v.settled) && Number.isInteger(v.settled.revision) && decisions.includes(v.settled.as as Settled) ? (v.settled as Bench['settled']) : undefined;
  return tidy<Bench>({
    ...readHandover(v),
    strokes: list(v.strokes, benchLimits.strokes).map((s) => ({
      ...readWish(s),
      revision: isObject(s) && Number.isInteger(s.revision) ? (s.revision as number) : bad(),
    })),
    joined: v.joined === true || undefined,
    settled,
  });
}

// ---- For the connector: say what a wish gets wrong, in words that help to correct it.
const quoted = (names: Iterable<string>) => [...names].map((n) => '“' + n + '”').join(', ');
export function wishProblem({ things, weathering }: Pick<Bench, 'things' | 'weathering'>, wishes: readonly Wish[]): string | undefined {
  const known = new Map(things.map((t) => [t.id, t]));
  for (const { ids, paints, story, age, layers, number, stains } of wishes) {
    if (!ids.length) return 'Name the models in ids, or write "all".';
    if (!paints?.length && story === undefined && age === undefined && !layers && number === undefined && !stains)
      return 'A change needs at least one of paints, story, age, layers, number or stains.';
    for (const id of ids) if (id !== 'all' && !known.has(id)) return `There is no “${id.slice(0, 40)}” here. ${things.length > 24 ? 'get_status lists the ids.' : 'There are ' + quoted(known.keys()) + '.'}`;
    for (const thing of chosen(things, ids)) {
      const who = `${thing.id} (${thing.name})`,
        able = weathering[thing.kind];
      for (const { part, color, sheen } of paints ?? []) {
        const found = thing.parts.find((p) => p.id === part);
        if (!found) return `${who} has no part “${part}”. Its parts are ${quoted(thing.parts.map((p) => p.id))}.`;
        if (color === undefined && sheen === undefined) return `Give the part “${part}” a color, a sheen or both.`;
        if (sheen !== undefined && ![...sheenNames, 'Auto'].includes(sheen)) return `A sheen is ${quoted(sheenNames)}, or “Auto” for the original one.`;
        if (sheen !== undefined && part === 'skin') return `The skin of ${who} takes a color, but no sheen.`;
      }
      if (story !== undefined && story !== 'Clean' && !able?.stories.some((s) => s.name === story))
        return `${who} can’t have the story “${story}”. For ${thing.kind} there are ${quoted(['Clean', ...(able?.stories.map((s) => s.name) ?? [])])}.`;
      for (const name of Object.keys(layers ?? {}))
        if (!able?.layers.includes(name)) return `${who} can’t have the layer “${name}”. For ${thing.kind} there are ${quoted(able?.layers ?? [])}.`;
      if (number !== undefined && thing.number === undefined) return `${who} has no number plate.`;
    }
  }
}
export const chosen = <T extends { id: string }>(things: readonly T[], ids: readonly string[]) =>
  ids.includes('all') ? things : things.filter((t) => ids.includes(t.id));

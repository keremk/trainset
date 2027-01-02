// A layout while it is being made with an AI model. The model sends what it wants: a track
// design, colors, light, views and scenery files. Positions, gaps, counts and prices are
// always worked out here. Nothing in this file touches the page or the renderer.
import type { Result, Design, Finding, Spot } from '../track/design.ts';
import { separateLoops, stallsOf, unit } from '../track/network.ts';
import { travelTag } from '../motion/motions.ts';
import { turntable } from '../track/parts.ts';
import { trackOf } from '../track/running.ts';
import { drafted, makers } from '../catalog/sets.ts';
import { catalog, isEngine, isVehicle, type ModelId, type VehicleId } from '../railway/catalog.ts';
import { longestOnBridge, roomOf, turntableView } from './facts.ts';
import { isColor, mix, number, plainColors, themeOf, type Colors } from './colors.ts';
import { format, type Light, type PiecePlan, type Ramp, type Project, type Shot, type Sky, type Vec } from './format.ts';
import { readBench, type Bench } from './bench.ts';
import { ambiences, readRecordings, type Ambience, type Recordings } from './sounds.ts';

export const draftFormat = 'layoutyard/draft@1';
// Scene distances are full-size metres. 0, 0 is the middle of the table and y = 0 its top.
// The renderer draws the table top at this height.
export const tableTop = -5.4;

export interface SkyWish {
  sun?: string;
  // 1 is a clear day
  strength?: number;
  sky?: string;
  bounce?: string;
  haze?: string;
  // 0 is crisp and 1 is fog
  mist?: number;
  brightness?: number;
}
export interface LightWish {
  // Where the sun stands: 0 is behind the table, 90 to its right, 180 in front.
  from?: number;
  height?: number;
  day?: SkyWish;
  evening?: SkyWish;
}
export interface ViewWish {
  follow?: string;
  id: string;
  name: string;
  look: Vec;
  from: Vec;
  // Landscape field of view in degrees
  angle?: number;
  blur?: number;
}
export interface Suggestion {
  kind: 'train' | 'building' | 'people' | 'scenery';
  name: string;
  note?: string;
  // One of the app's own models
  model?: string;
  // A real product to buy
  article?: string;
}
export interface Setting {
  description?: string;
  place?: string;
  era?: string;
  train?: string[];
  speed?: number;
  ambience?: Ambience;
  // Trains on loops that the first train can't reach, and engines in the stalls of a roundhouse
  others?: { track: string; train?: string[]; speed?: number; backwards?: boolean }[];
  colors?: Colors;
  light?: LightWish;
  views?: ViewWish[];
  suggestions?: Suggestion[];
}
export interface TrackVersion {
  revision: number;
  plan: PiecePlan;
  design: Design;
  places: Spot[];
  crossings: Result['crossings'];
  findings: Finding[];
}
export interface Draft {
  format: typeof draftFormat;
  id: string;
  title: string;
  // The AI app that works on it, if known
  by?: string;
  // Goes up with every change
  revision: number;
  track?: TrackVersion;
  // The track version that the owner agreed to in the conversation with their AI app
  approved?: number;
  setting: Setting;
  files: Record<string, { text: string; revision: number }>;
  sounds?: Recordings;
  // What the last change to the scenery was for, in the AI app's words
  latest?: string;
  // The result of the last scenery check in the app
  checked?: { revision: number; ok: boolean; notes: string[] };
  // No layout, but models from the owner's Build view. There is no track then, and no landscape.
  bench?: Bench;
}
export const newDraft = (id: string, title: string): Draft => ({
  format: draftFormat,
  id,
  title,
  revision: 1,
  setting: {},
  files: {},
});

export const kitVersion = 1;
export const fileName = /^(landscape|(models|shared)\/[a-z][a-z\d-]{0,39})\.js$/;
export const limits = { file: 120_000, files: 100, total: 1_500_000, models: 40 };

// ---- Text from outside goes into the page's markup. Characters with a meaning there are
// replaced by look-alikes, so no name can add an element, an attribute or an entity.
const lookAlike: Record<string, string> = { '<': '‹', '>': '›', '"': '”', '`': '’' };
export const plain = (text: string) =>
  text
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f\u2028\u2029\u202a-\u202e\u2066-\u2069]/g, ' ')
    .replace(/[<>"`]/g, (c) => lookAlike[c])
    .replace(/&(?=#?\w+;)/g, '＆');
export function plainDeep<T>(value: T, depth = 0): T {
  if (depth > 12) throw Error('This layout file is nested too deeply.');
  if (typeof value === 'string') return plain(value.slice(0, 5000)) as T;
  if (typeof value === 'number' && !Number.isFinite(value)) throw Error('This layout file has a bad number.');
  if (Array.isArray(value)) return value.map((v) => plainDeep(v, depth + 1)) as T;
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value)
        // These would decide what an object looks like as text.
        .filter(([k]) => !['toString', 'valueOf', 'toJSON', '__proto__'].includes(k))
        .map(([k, v]) => [plain(k), plainDeep(v, depth + 1)]),
    ) as T;
  return value;
}
export const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export const draftId = /^[a-z\d-]{3,64}$/;
// Names that mean something else in an address or in the catalog
export const reserved = (id: string) =>
  ['lapland', 'falkenried', 'bernina', 'kyoto', 'montana', 'falkenried-1945', 'new', drafted, ...Object.keys(makers)].includes(id);

// Far more than the largest table needs, and little enough to draw at once
const planLimits = { values: 60_000, reach: 50_000, rails: 500_000, lines: 300, corners: 100, bays: 80, turntables: 8 };
export function soundPlan(plan: PiecePlan, starter = false) {
  let values = 0;
  const walk = (v: unknown): boolean => {
    if (++values > planLimits.values) return false;
    // The one article number that is larger than any distance
    if (typeof v === 'number') return Math.abs(v) <= planLimits.reach || v === turntable.connection;
    return !v || typeof v !== 'object' || Object.values(v).every(walk);
  };
  const point = (v: unknown, length: number) => Array.isArray(v) && v.length >= length && v.slice(0, length).every(Number.isFinite);
  if (!isObject(plan)) return false;
  const { outline, joints, lines, routes, circuits = [], bridges = [], turnouts = {}, turntables = [] } = plan;
  // Only the geometry uses table distances. An extra setting such as a color can be far larger.
  if (!walk({ outline, joints, lines, routes, circuits, bridges, turnouts, turntables, level: plan.level, start: plan.start })) return false;
  if (typeof plan.title !== 'string' || typeof plan.summary !== 'string' || !Number.isFinite(plan.level) || !Number.isFinite(plan.start)) return false;
  if (!Array.isArray(outline) || outline.length < 3 || outline.length > planLimits.corners || !outline.every((p) => point(p, 2))) return false;
  if (!isObject(joints) || !Object.values(joints).every((p) => point(p, 3))) return false;
  if (!Array.isArray(lines) || lines.length > planLimits.lines) return false;
  for (const line of lines) {
    if (![line.id, line.from, line.to].every((v) => typeof v === 'string') || !Array.isArray(line.pieces) || !line.pieces.length) return false;
    if (!(line.ramps ?? []).every((r: Ramp) => point(r.rise, 2) && Number.isFinite(r.ease))) return false;
  }
  if (!Array.isArray(routes) || !routes.length || !Array.isArray(circuits)) return false;
  for (const service of [...routes, ...circuits]) {
    if (typeof service.id !== 'string' || !Array.isArray(service.over) || !service.over.length ||
        !service.over.every((id: unknown) => typeof id === 'string')) return false;
  }
  // Drawn branches are part of old starter copies, including Bernina.
  for (const turnout of Object.values(turnouts)) {
    if (!isObject(turnout)) return false;
    const { drawn } = turnout;
    if (drawn !== undefined && (!starter || !point(drawn, 2) || drawn[0] <= 0 || !drawn[1] || Math.abs(drawn[1]) > 360)) return false;
  }
  if (!bridges.every(({ bays }) => Number.isInteger(bays) && bays > 0 && bays <= planLimits.bays)) return false;
  if (!Array.isArray(turntables) || turntables.length > planLimits.turntables || new Set(turntables.map((t) => t?.id)).size < turntables.length) return false;
  for (const t of turntables) {
    if (!isObject(t) || typeof t.id !== 'string' || !/^[a-z][\w-]{0,40}$/.test(t.id) || (t.name !== undefined && typeof t.name !== 'string')) return false;
    // The bridge has to begin at one of its tracks.
    if (t.home !== undefined && !lines.some((l) => [l.from, l.to].includes(t.id + ':' + t.home))) return false;
  }
  // Compile every route, including the ones the opening train doesn't use. Bound the total
  // sampling work for the drawing and scenery, even when a short list describes huge arcs.
  const track = trackOf(plan);
  if (track.single || !(track.extent.x > 0 && track.extent.z > 0)) return false;
  const length = track.runs.reduce((sum, run) => sum + run.length, 0);
  return length <= planLimits.rails && [...routes, ...circuits].every(({ id }) => track.route(id).length > 0);
}
const text = (value: unknown, most: number) => (typeof value === 'string' ? value.slice(0, most) : undefined);
const objects = <T>(value: readonly T[] | undefined, most: number) =>
  (Array.isArray(value) ? value : []).filter(isObject).slice(0, most) as T[];
// A station that could never fit on the board is no help to the scenery builder.
export function readPlaces(places: readonly Spot[], plan: PiecePlan) {
  const { left, right, back, front } = trackOf(plan).box;
  const span = Math.hypot(right - left, front - back);
  return objects(places, 40).filter((p) =>
    typeof p.id === 'string' && /^[a-z][\w-]{0,40}$/.test(p.id) &&
    [p.x, p.z, p.height, p.degrees, p.length].every((n) => Number.isFinite(n) && Math.abs(n) <= planLimits.reach) &&
    p.length > 0 && p.length <= span && p.x >= left - span && p.x <= right + span && p.z >= back - span && p.z <= front + span
  ).map((p) => ({ ...p, name: text(p.name, 60) ?? p.id }));
}
// Keep what has the right kind of value. The rest falls back to a default later.
function readSetting(value: unknown): Setting {
  if (!isObject(value)) return {};
  const s = value as Setting;
  const setting: Setting = {
    ...s,
    description: text(s.description, 200),
    place: text(s.place, 60),
    era: text(s.era, 60),
    ambience: ambiences.find((name) => name === s.ambience),
    ...(s.others ? { others: objects(s.others, 12) } : {}),
    ...(s.views ? { views: objects(s.views, 12).map((v) => ({ ...v, name: text(v.name, 60) ?? 'View' })) } : {}),
    ...(s.suggestions
      ? {
          suggestions: objects(s.suggestions, 40).map((v) => ({
            kind: v.kind,
            name: text(v.name, 60) ?? 'Without a name',
            note: text(v.note, 160),
            model: text(v.model, 60),
            article: text(v.article, 24),
          })),
        }
      : {}),
    light: isObject(s.light)
      ? { ...s.light, day: isObject(s.light.day) ? s.light.day : undefined, evening: isObject(s.light.evening) ? s.light.evening : undefined }
      : undefined,
    colors: isObject(s.colors) ? s.colors : undefined,
  };
  // An empty field would look like a wish.
  return Object.fromEntries(Object.entries(setting).filter(([, v]) => v !== undefined));
}

// The current scenery and the last working version use the same file format.
export function readFiles(files: Draft['files']): Draft['files'] {
  if (!isObject(files)) throw Error('This layout file has no list of scenery files.');
  const result: Draft['files'] = {};
  let total = 0;
  for (const [name, file] of Object.entries(files)) {
    if (!fileName.test(name) || typeof file?.text !== 'string') throw Error('Unknown scenery file ' + plain(name));
    total += file.text.length;
    result[name] = { text: file.text, revision: Number(file.revision) || 1 };
  }
  if (total > limits.total || Object.keys(result).length > limits.files)
    throw Error('This layout has too much scenery code.');
  return result;
}

// Check a draft from a file or the server before anything uses it.
export function readDraft(value: unknown): Draft {
  if (!isObject(value) || value.format !== draftFormat) throw Error('This is not a Layout Yard layout.');
  const { files, sounds, ...rest } = value as unknown as Draft;
  const draft = plainDeep(rest) as Draft;
  draft.files = readFiles(files);
  if (typeof draft.id !== 'string' || !draftId.test(draft.id)) throw Error('This layout file has no valid name.');
  draft.title = text(draft.title, 80)?.trim() || 'Untitled layout';
  draft.revision = Number.isInteger(draft.revision) ? draft.revision : 1;
  if (typeof draft.by !== 'string') delete draft.by;
  draft.setting = readSetting(draft.setting);
  draft.latest = text(draft.latest, 160);
  if (!draft.latest) delete draft.latest;
  if (sounds !== undefined) draft.sounds = readRecordings(sounds);
  if (draft.bench) draft.bench = readBench(draft.bench);
  if (draft.track) {
    const { track } = draft;
    try {
      if (!isObject(track) || !Number.isInteger(track.revision) || !soundPlan(track.plan)) throw Error();
      track.places = readPlaces(track.places, track.plan);
      compose(draft);
    } catch (cause) {
      throw Error('The track in this layout file is damaged. Try another copy.', { cause });
    }
    track.crossings = objects(track.crossings, 40).filter((c) => [c.x, c.z, c.clear].every(Number.isFinite));
    for (const c of track.crossings) [c.over, c.under] = [text(c.over, 60) ?? '', text(c.under, 60) ?? ''];
    track.findings = objects(track.findings, 100).filter((f) => typeof f.text === 'string');
  }
  return draft;
}

// ---- From a draft to a project

const clamp = (value: unknown, low: number, high: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(high, Math.max(low, value)) : fallback;
const color = (value: unknown, fallback: number) => (isColor(value) ? number(value) : fallback);

const clearDay: Sky = {
  sun: [0xffe6c8, 3.9],
  fill: [0xc6dcff, 0xc9b59c, 0.82],
  side: [0xd9e4ff, 0.9],
  reflections: 0.44,
  fog: [0xd3dce3, 0.00157],
  exposure: 0.98,
};
const evening: Sky = {
  sun: [0x8fa3d8, 0.91],
  fill: [0xacbdfb, 0x776a7d, 0.71],
  side: [0xffbc84, 0.27],
  reflections: 0.154,
  fog: [0x45507a, 0.0032],
  exposure: 1.79,
};
const skyOf = (base: Sky, wish: SkyWish = {}): Sky => ({
  sun: [color(wish.sun, base.sun[0]), base.sun[1] * clamp(wish.strength, 0.15, 1.6, 1)],
  fill: [color(wish.sky, base.fill[0]), color(wish.bounce, base.fill[1]), base.fill[2]],
  side: base.side,
  reflections: base.reflections,
  fog: [
    color(wish.haze, base.fog[0]),
    wish.mist === undefined ? base.fog[1] : 0.0006 + 0.0075 * clamp(wish.mist, 0, 1, 0.12) ** 1.5,
  ],
  exposure: base.exposure * clamp(wish.brightness, 0.6, 1.5, 1),
});

const round = (v: number) => Math.round(v * 1000) / 1000;
const degrees = Math.PI / 180;
export function lightOf(wish: LightWish = {}, half: { x: number; z: number }): Light {
  const from = clamp(wish.from, -360, 360, 130) * degrees,
    height = clamp(wish.height, 12, 80, 42) * degrees;
  // Fit the shadow box around the table and everything up to 30 m above it.
  const toSun = [
    Math.sin(from) * Math.cos(height),
    Math.sin(height),
    -Math.cos(from) * Math.cos(height),
  ];
  const right = [Math.cos(from), 0, Math.sin(from)];
  const up = [
    toSun[1] * right[2] - toSun[2] * right[1],
    toSun[2] * right[0] - toSun[0] * right[2],
    toSun[0] * right[1] - toSun[1] * right[0],
  ];
  const reach = [0, 0, 0];
  for (const x of [-half.x, half.x])
    for (const z of [-half.z, half.z])
      for (const y of [tableTop - 4, 30])
        [right, up, toSun].forEach((axis, i) => {
          reach[i] = Math.max(reach[i], Math.abs(axis[0] * x + axis[1] * y + axis[2] * z));
        });
  const distance = reach[2] + 20;
  return {
    sun: toSun.map((v) => round(v * distance)) as unknown as Vec,
    shadow: [Math.ceil(reach[0] + 2), Math.ceil(reach[1] + 2), Math.ceil(distance + reach[2] + 10)],
    day: skyOf(clearDay, wish.day),
    dusk: skyOf(evening, wish.evening),
  };
}

const vec = (value: unknown): Vec | undefined =>
  Array.isArray(value) && value.length === 3 && value.every((v) => Number.isFinite(v))
    ? (value.map((v) => clamp(v, -900, 900, 0)) as unknown as Vec)
    : undefined;
const lift = ([x, y, z]: Vec): Vec => [round(x), round(y + tableTop), round(z)];

// Table millimetres to scene metres
export const sceneOf = (track: { center: { x: number; z: number } }, x: number, z: number) =>
  [round((x - track.center.x) * unit), round((z - track.center.z) * unit)] as const;

function shotsOf(draft: Draft, track: ReturnType<typeof trackOf>) {
  const shots: Shot[] = [];
  for (const wish of draft.setting.views ?? []) {
    const look = vec(wish.look),
      from = vec(wish.from);
    if (!look || !from || typeof wish.id !== 'string' || !/^[a-z][\w-]*$/.test(wish.id)) continue;
    if (['follow', 'side', 'cab', 'layout', 'free'].includes(wish.id) || shots.some((s) => s.id === wish.id))
      continue;
    const angle = clamp(wish.angle, 18, 70, 38);
    shots.push({
      id: wish.id,
      name: String(wish.name ?? wish.id),
      ...(travelTag(wish.follow) ? { follow: wish.follow, target: look, from } : { target: lift(look), from: lift(from) }),
      fov: [angle, Math.min(75, angle * 1.35)],
      blur: clamp(wish.blur, 0, 1, 0.4),
    });
  }
  // Without views of its own, a layout still shows its turntables, stations and bridges.
  const places = [...draft.track!.places].sort((a, b) => Number(b.kind === 'station') - Number(a.kind === 'station'));
  const own = shots.length;
  for (const table of own ? [] : track.turntables) {
    const { look, from } = turntableView(track, table);
    shots.push({ id: table.id, name: table.name, target: lift(look), from: lift(from), fov: [44, 60] });
  }
  if (!own)
    for (const place of places.slice(0, 6)) {
      const [x, z] = sceneOf(track, place.x, place.z),
        a = place.degrees * degrees;
      const y = place.height * unit;
      // Look from the side that has more table in front of it
      const side = z > 0 ? 1 : -1,
        across = Math.cos(a) * side >= 0 ? 1 : -1;
      const out = place.kind === 'bridge' ? 30 : 13;
      shots.push({
        id: place.id,
        name: place.name,
        target: lift([x, y + 2, z]),
        from: lift([
          x - Math.cos(a) * 17 - Math.sin(a) * out * across,
          y + (place.kind === 'bridge' ? 5 : 4.4),
          z - Math.sin(a) * 17 + Math.cos(a) * out * across,
        ]),
      });
    }
  return shots;
}

export const saveName = (id: string) => 'layoutyard.project.' + id;
export function compose(draft: Draft): Project {
  if (!draft.track) throw Error('This layout has no track yet.');
  const { setting } = draft;
  const track = trackOf(draft.track.plan),
    half = track.extent;
  const colors: Colors = {
    ...plainColors,
    ...Object.fromEntries(Object.entries(setting.colors ?? {}).filter(([, v]) => isColor(v))),
  };
  const theme = themeOf(colors);
  const size = [round(half.x * 2.3), round(half.z * 2.3)] as const;
  const corner = ([x, z]: readonly [number, number]) =>
    [
      Math.round(256 + ((x - track.center.x) * unit * 512) / size[0]),
      Math.round(160 + ((z - track.center.z) * unit * 320) / size[1]),
    ] as const;
  const made = Object.keys(draft.files).length > 0 && draft.approved === draft.track.revision;
  // Vehicles of the app, and those that come with the scenery files
  const known = (list: unknown) =>
    (Array.isArray(list) ? list : []).filter(
      (id: unknown): id is VehicleId =>
        typeof id === 'string' &&
        (id.startsWith('made/')
          ? made && Object.hasOwn(draft.files, 'models/' + id.slice(5) + '.js')
          : Object.hasOwn(catalog, id) && isVehicle(id as ModelId)),
    );
  const wished = known(setting.train),
    train: VehicleId[] = wished.length ? wished : ['branch', 'coach', 'coach', 'coach'];
  const others: NonNullable<Project['others']>[number][] = separateLoops(track).map((loop) => {
    const wish = setting.others?.find((o) => typeof o?.track === 'string' && o.track + '-loop' === loop.id),
      service = known(wish?.train);
    return {
      loop: loop.id,
      ...(service.length ? { service } : {}),
      ...(wish?.speed === undefined ? {} : { speed: clamp(wish.speed, 5, 200, 50) }),
      ...(typeof wish?.backwards === 'boolean' ? { backwards: wish.backwards } : {}),
    };
  });
  // Engines in the stalls of a roundhouse. One of them stands there even if nobody asked for it.
  const stalls = stallsOf(track),
    parked = (setting.others ?? []).filter((o) => stalls.some(({ run }) => run.id === o?.track));
  for (const wish of parked) {
    const service = known(wish.train);
    if (service.length) others.push({ loop: 'line:' + wish.track, service, ...(typeof wish.backwards === 'boolean' ? { backwards: wish.backwards } : {}) });
  }
  if (stalls.length && !parked.length) {
    const { run } = stalls[Math.floor((stalls.length - 1) / 2)],
      room = Math.min(longestOnBridge, roomOf(run)),
      engine = [...train, 'shunter' as const].find((id) => Object.hasOwn(catalog, id) && isEngine(id) && catalog[id].length < room - 1);
    if (engine) others.push({ loop: 'line:' + run.id, service: [engine], backwards: true });
  }
  const wide = round(half.x * 1.2 + 3),
    tall = round(half.z * 0.96 + 21.5);
  return {
    format,
    id: draft.id,
    revision: draft.revision,
    title: draft.title,
    description: setting.description ?? draft.track.plan.summary,
    place: setting.place ?? 'Your layout',
    era: setting.era ?? 'Any era',
    save: saveName(draft.id),
    track: draft.track.plan,
    service: train,
    speed: clamp(setting.speed, 5, 200, 50),
    ambience: setting.ambience ?? 'meadow',
    ...(others.length ? { others } : {}),
    theme,
    bench: [number(mix(theme['case-2'], '#000000', 0.12)), number(mix(theme['case-3'], '#000000', 0.12))],
    look: {
      light: lightOf(setting.light, half),
      lampHeight: [0, 0],
      shade: { size, shape: track.outline.map(corner) },
      cameras: {
        shots: shotsOf(draft, track),
        table: {
          fit: [tall, wide],
          target: [0, tableTop + 5, 0],
          from: [-0.156, 0.734, 0.662],
          limit: round(Math.max(340, 2.6 * wide)),
          // On a phone, look along the table instead of across it.
          ...(half.x > 1.25 * half.z ? { upright: { fit: [round(half.x * 1.2), round(half.z * 1.62)], from: [0.63, 0.76, 0.16] } } : {}),
        },
        floor: tableTop + 0.54,
        ceiling: 43,
      },
    },
    scene: made
      ? {
          kind: 'made',
          kit: kitVersion,
          files: Object.fromEntries(Object.entries(draft.files).map(([name, { text }]) => [name, text])),
          places: draft.track.places,
        }
      : { kind: 'bare' },
  };
}

// What a scenery file can use. landscape.js gets the whole kit. A file in models/ gets
// the same tools for one building, person or vehicle that stands at 0, 0, 0.
import * as T from 'three';
import { Batch, PI, TAU, clamp, lettering, random, smooth, texture, type V } from '../render/kit.ts';
import { granules, masonry, pebbles, timber } from '../world/materials.ts';
import { person } from '../world/figures.ts';
import type { Figure } from '../railway/figures.ts';
import { catalog, isScenery, type ModelId } from '../railway/catalog.ts';
import { dimensions } from '../world/plots.ts';
import { collector } from '../vehicles/swiss-gear.ts';
import { finishes } from './finishes.ts';
import { hull } from '../vehicles/swiss.ts';
import { dress, night, time, type Dress } from './dress.ts';
import { inside, Land, blend, noise, pathOf, rgb, soil, type GroundWish, type Leveled, type Paint, type Path } from './ground.ts';
import {
  door,
  fence,
  gableRoof,
  hipRoof,
  loft,
  platform,
  road,
  sign,
  wall,
  water,
  window as pane,
  wires,
  type FenceWish,
  type PlatformWish,
  type RoadWish,
  type WaterWish,
  type WiresWish,
} from './parts.ts';
import { drawGrass, drawTrees, regions, type Grown, type Tree, type Tuft } from './plants.ts';
import type { Place, TrackView } from './track.ts';
import { finite, moves, type Moving, type Deck, type Lamp, type ModelInfo, type PlacedModel, type TrackStyle, type Trunk } from './wire.ts';

export interface Spot {
  x: number;
  z: number;
  y?: number;
  turn?: number;
  size?: number;
  color?: Paint;
}
export interface Plot extends Leveled {
  model: string;
  y?: number;
  turn: number;
  color?: number;
}
export interface PutWish {
  x: number;
  z: number;
  y?: number;
  turn?: number;
  color?: Paint;
}
export interface ScatterWish {
  // Chance from 0 to 1 at a point
  where?: (x: number, z: number, land: { y: number; slope: number; rail: number }) => number | boolean;
  // Metres from the middle of a track
  clear?: number;
  // Metres between two spots, and from buildings, roads and platforms
  gap?: number;
  seed?: number;
  // Metres from the table's edge
  edge?: number;
}
export interface GrassWish {
  // Tufts per square metre, up to 12
  amount?: number;
  height?: number;
  color?: Paint | ((x: number, z: number) => Paint);
  where?: ScatterWish['where'];
  seed?: number;
}
const round = (n: number) => Math.round(n * 10) / 10;
const ink = new T.Color();
const hex = (p: Paint) => ink.setRGB(...rgb(p)).getHex();

// Stop at a wrong number right where the author wrote it. Otherwise it would only show
// up as a missing shape, or as a mesh that the page refuses.
const sound = new WeakSet<T.BufferGeometry>();
const three = (v: unknown): v is V => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
const shown = (v: unknown) => (Array.isArray(v) ? '[' + v.join(', ') + ']' : String(v));
const mixed = new T.Color();
class CheckedBatch extends Batch {
  override add(...shape: Parameters<Batch['add']>) {
    const [g, color, at, size, skin, turn] = shape;
    for (const [name, v] of Object.entries({ position: at, size: size ?? [1, 1, 1], turn: turn ?? [0, 0, 0] }))
      if (!three(v) && !(v instanceof T.Quaternion || v instanceof T.Euler))
        throw Error(`The ${name} of this shape is ${shown(v)}. It needs three numbers: [x, y, z].`);
    if (color === undefined || color === null || Number.isNaN(color)) throw Error('This shape has no color.');
    if (skin && !(skin instanceof T.Material))
      throw Error('The finish of this shape is ' + shown(skin) + '. Use one from kit.finish, or kit.material().');
    // kit.blend gives its colors as three shares of red, green and blue.
    if (Array.isArray(color)) {
      if (!three(color)) throw Error('The color of this shape is ' + shown(color) + '. As a list it needs three numbers.');
      shape[1] = mixed.setRGB(...(color as V));
    }
    if (!sound.has(g)) {
      if (!finite(g)) throw Error('This shape has corners that are not numbers. Check its sizes for a missing value or a division by zero.');
      sound.add(g);
    }
    super.add(...shape);
  }
  // Turn and scale can be left out, and a scale can be one number.
  override stamp(at: V, turn?: number | V | (() => void), size?: number | V | (() => void), draw?: () => void) {
    const run = [turn, size, draw].find((o) => typeof o === 'function') as (() => void) | undefined,
      spin = typeof turn === 'function' ? 0 : (turn ?? 0),
      scale = typeof size === 'function' || size === undefined ? 1 : size,
      sizes = typeof scale === 'number' ? ([scale, scale, scale] as V) : scale;
    if (!run) throw Error('b.stamp needs a function that draws: b.stamp(at, turn, scale, () => { … }).');
    for (const [name, v] of Object.entries({ position: at, turn: typeof spin === 'number' ? [0, spin, 0] : spin, scale: sizes }))
      if (!three(v)) throw Error(`The ${name} in b.stamp is ${shown(v)}. It needs three numbers: [x, y, z].`);
    super.stamp(at, spin, sizes, run);
  }
}

// Methods work on their own too: const { plot, y } = kit.
function untie(kit: object) {
  for (let p = Object.getPrototypeOf(kit); p !== Object.prototype; p = Object.getPrototypeOf(p))
    for (const [name, { value }] of Object.entries(Object.getOwnPropertyDescriptors(p)))
      if (typeof value === 'function' && name !== 'constructor' && !Object.hasOwn(kit, name))
        Object.defineProperty(kit, name, { value: value.bind(kit) });
}

export type Sizes = Map<string, ModelInfo>;
export class Kit {
  readonly T = T;
  readonly PI = PI;
  readonly TAU = TAU;
  readonly clamp = clamp;
  readonly smooth = smooth;
  readonly random = random;
  readonly noise = noise;
  // Between two colors, and between two numbers
  readonly blend = blend;
  readonly mix = (a: number, b: number, share: number) => a + (b - a) * clamp(share, 0, 1);
  readonly rgb = rgb;
  readonly texture = texture;
  readonly lettering = lettering;
  readonly finish = finishes;
  readonly granules = granules;
  readonly masonry = masonry;
  readonly pebbles = pebbles;
  readonly timber = timber;
  readonly soil = soil;
  readonly time = time;
  readonly night = night;
  readonly loft = loft;
  readonly hull = hull;
  readonly wall = wall;
  readonly window = pane;
  readonly door = door;
  readonly sign = sign;
  readonly gableRoof = gableRoof;
  readonly hipRoof = hipRoof;

  readonly root = new T.Scene();
  protected batches: [Batch, string, Moving?][] = [];
  readonly notes = new Set<string>();
  moves = false;

  constructor() {
    untie(this);
  }

  // Join many small pieces into a few meshes. Start one per thing that you build.
  batch(name = 'Scenery') {
    const b = new CheckedBatch();
    this.batches.push([b, name]);
    return b;
  }
  // Parts of a vehicle that move as it drives. Draw them around 0, 0, 0, which is the middle of
  // the axle or, on a rod, the crank pin. A wheel turns. A coupling rod goes round in a circle
  // and stays level. A link is the rod from the pin to the piston. A piston slides.
  moving(
    wish: { x: number; y: number; radius: number; does?: Moving['does']; crank?: number; phase?: number; length?: number; rise?: number },
    name = 'Moving part',
  ) {
    const { x, y, radius, does = 'turn', crank = 0, phase = 0, length = 0, rise = 0 } = wish;
    if (![x, y, radius, crank, phase, length, rise].every(Number.isFinite) || radius <= 0)
      throw Error('kit.moving needs x and y of the axle and the radius of the wheel, in metres.');
    if (!moves.includes(does)) throw Error('In kit.moving, does is one of: ' + moves.join(', ') + '.');
    const b = new CheckedBatch();
    this.moves = true;
    if (does === 'link' && Math.abs(length) <= Math.abs(crank) + Math.abs(rise))
      throw Error('In kit.moving, a link needs its length, and it must be longer than crank and rise together.');
    this.batches.push([b, name, { x, y, radius, does, crank, phase, length, rise }]);
    return b;
  }
  add<O extends T.Object3D>(object: O, name?: string) {
    if (name) object.name = name;
    this.root.add(object);
    return object;
  }
  mesh(geometry: T.BufferGeometry, material: T.Material | T.Material[], name = 'Shape') {
    const mesh = new T.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return this.add(mesh, name);
  }
  // A surface of your own. "dress" has GLSL for its color, roughness, relief and glow.
  material(look: T.MeshStandardMaterialParameters & { dress?: Dress } = {}) {
    const { dress: parts, ...rest } = look;
    const m = new T.MeshStandardMaterial({ roughness: 0.85, vertexColors: rest.color === undefined, ...rest });
    return parts ? dress(m, parts) : m;
  }
  // Something that shines: by day and in the evening, from 0 to about 4
  glow(color: T.ColorRepresentation, evening = 2.4, day = 0.15, rest: T.MeshStandardMaterialParameters = {}) {
    const m = new T.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: day,
      roughness: 0.5,
      ...rest,
    });
    m.userData.night = [day, evening];
    return m;
  }
  figure(look: Partial<Figure> & { pose?: Figure['model'] } = {}) {
    const { pose = 'passenger', ...rest } = look;
    return person(this.root, 0, 0, 0, 0, {
      model: pose,
      coat: 0x4a5a6c,
      trousers: 0x2c2f36,
      hat: 0x3c342d,
      skin: 0xd6a07a,
      hair: 0x3a2a20,
      height: 1,
      stance: [0.105, 0.08, 0.3],
      headYaw: 0.2,
      jaw: 0,
      nose: 1,
      ...rest,
    });
  }
  pantograph(b: Batch, x: number, y: number, direction: 1 | -1 = 1, raised = true) {
    collector(b, x, y, direction, raised);
  }
  settle() {
    for (const [batch, name, moving] of this.batches) {
      const group = batch.build(this.root, name);
      if (!moving) continue;
      group.position.set(moving.x, moving.y, 0);
      for (const mesh of group.children) mesh.userData.moving = moving;
    }
    this.batches = [];
  }
}

export interface Taken {
  name: string;
  x: number;
  z: number;
  w: number;
  d: number;
  turn: number;
  y: number;
}
export class LandscapeKit extends Kit {
  readonly table;
  readonly track;
  readonly places: Place[];
  readonly decks: Deck[] = [];
  readonly fixtures: { x: number; z: number; r: number }[] = [];
  readonly trunks: Trunk[] = [];
  readonly placed: PlacedModel[] = [];
  readonly lamps: Lamp[] = [];
  readonly pools: { outline: [number, number][]; y: number }[] = [];
  readonly paths: Path[] = [];
  readonly taken: Taken[] = [];
  readonly planted: Grown[] = [];
  style: TrackStyle = {};
  winter = false;
  private land?: Land;
  private wish?: GroundWish;
  private view: TrackView;
  private infos: Sizes;
  private counts = new Map<string, number>();

  constructor(view: TrackView, infos: Sizes) {
    super();
    this.view = view;
    this.infos = infos;
    this.places = view.places;
    this.table = { x: view.half.x, z: view.half.z, outline: view.outline, edge: view.edge };
    this.track = { lines: view.lines, routes: view.routes, near: view.near };
  }
  place(id: string) {
    const place = this.places.find((p) => p.id === id || p.name === id);
    if (!place) throw Error('There is no place "' + id + '". Use one of: ' + this.places.map((p) => p.id).join(', '));
    return place;
  }

  // The land. Call this once, before anything that stands on it.
  ground(wish: GroundWish) {
    if (this.land?.made) throw Error('Call kit.ground only once.');
    this.wish = { ...wish, snow: wish.snow ?? (this.winter ? 1 : 0) };
    this.land = new Land(this.view, wish, this.decks);
    return { at: this.y, slope: this.land.slope };
  }
  get surveyed() {
    return (this.land ??= new Land(this.view, undefined, this.decks));
  }
  get made() {
    return !!this.wish;
  }
  // Height of the land or the platform at a point
  y = (x: number, z: number) => {
    const deck = this.under(x, z);
    return deck ? deck.y : this.surveyed.at(x, z);
  };
  private under(x: number, z: number, pad = 0) {
    return this.decks.find((d) => within(d, d.width, d.depth, x, z, pad));
  }
  path(points: [number, number][], width = 4, closed = false) {
    return pathOf(points, width, closed);
  }

  // Room for a model. Pass it to kit.ground's "level", and then to kit.put.
  plot(model: string, x: number, z: number, turn = 0, more: { y?: number; margin?: number; color?: Paint } = {}): Plot {
    const [w, d] = this.size(model),
      margin = more.margin ?? 0.9;
    return {
      model,
      x,
      z,
      turn,
      width: w + margin * 2,
      depth: d + margin * 2,
      ...(more.y === undefined ? {} : { y: more.y }),
      ...(more.color === undefined ? {} : { color: hex(more.color) }),
    };
  }
  size(model: string): [number, number] {
    const made = this.infos.get(model);
    if (made) return made.size;
    if (Object.hasOwn(catalog, model) && isScenery(model as ModelId)) return dimensions(model as never);
    const known = [...this.infos.keys(), ...Object.keys(catalog).filter((id) => isScenery(id as ModelId))];
    throw Error('There is no building or person "' + model + '". Use one of: ' + known.join(', '));
  }
  // Stand a model on the land or a platform. The owner can move it later.
  put(model: string | Plot, wish?: PutWish) {
    const o = typeof model === 'string' ? { model, ...(wish ?? { x: 0, z: 0 }) } : { ...model, ...wish };
    const size = this.size(o.model),
      own = this.infos.get(o.model),
      kind = own?.kind ?? (catalog[o.model as ModelId].kind === 'People' ? 'person' : 'building');
    if (kind !== 'building' && kind !== 'person') throw Error('Only buildings and people can stand in the scenery.');
    const turn = o.turn ?? 0,
      y = this.y(o.x, o.z);
    const base = o.model.replace(/[^a-z]/gi, '').toLowerCase() || 'model';
    const n = (this.counts.get(base) ?? 0) + 1;
    this.counts.set(base, n);
    this.placed.push({
      id: base + '-' + n,
      model: own ? 'made/' + o.model : o.model,
      x: o.x,
      y,
      z: o.z,
      turn,
      ...(o.color === undefined ? {} : { color: hex(o.color) }),
    });
    this.taken.push({ name: own?.name ?? o.model, x: o.x, z: o.z, w: size[0], d: size[1], turn, y });
    return { x: o.x, y, z: o.z, turn };
  }

  // Free spots: away from tracks, buildings, roads, platforms and water
  scatter(count: number, wish: ScatterWish = {}) {
    const { where, clear = 3.2, gap = 0, seed = 1, edge = 0.4 } = wish;
    const r = random(Math.abs(Math.round(seed)) * 7919 + 17),
      { x: w, z: d } = this.view.half;
    const out: { x: number; y: number; z: number; slope: number; rail: number; turn: number; size: number }[] = [];
    const cell = Math.max(gap, 0.5),
      near = new Map<number, { x: number; z: number }[]>();
    const key = (x: number, z: number) => (Math.floor(x / cell) + 2000) * 4001 + Math.floor(z / cell) + 2000;
    const most = Math.min(1_500_000, count * 12);
    for (let i = 0; i < most && out.length < Math.min(count, 320_000); i++) {
      const x = (r() * 2 - 1) * w,
        z = (r() * 2 - 1) * d,
        chance = r(),
        turn = r() * TAU,
        size = r();
      if (this.view.edge(x, z) < edge) continue;
      const hit = this.view.near(x, z, Math.max(12, clear)),
        rail = hit?.distance ?? 40;
      if (rail < clear) continue;
      const y = this.surveyed.at(x, z);
      if (hit && rail < clear + 1.5 && hit.y < y - 4) continue;
      const slope = this.surveyed.slope(x, z);
      const wanted = where ? where(x, z, { y, slope, rail }) : 1;
      if (chance >= Number(wanted) || this.occupied(x, z, Math.min(gap, 2) * 0.5 + 0.3, y)) continue;
      if (gap) {
        let close = false;
        for (let a = -1; a <= 1 && !close; a++)
          for (let b = -1; b <= 1 && !close; b++)
            close = !!near.get(key(x + a * cell, z + b * cell))?.some((p) => Math.hypot(p.x - x, p.z - z) < gap);
        if (close) continue;
        const k = key(x, z);
        if (!near.has(k)) near.set(k, []);
        near.get(k)!.push({ x, z });
      }
      out.push({ x, y, z, slope, rail, turn, size });
    }
    return out;
  }
  occupied = (x: number, z: number, pad = 0, y = this.surveyed.at(x, z)) => {
    if (this.under(x, z, pad)) return true;
    if (this.taken.some((o) => within(o, o.w, o.d, x, z, pad))) return true;
    if (this.fixtures.some((f) => Math.hypot(f.x - x, f.z - z) < f.r + pad)) return true;
    if (this.pools.some((p) => y < p.y + 0.12 && inside(p.outline, x, z))) return true;
    return this.ways().has(Math.round(x) * 4001 + Math.round(z), x, z, pad);
  };
  private waysOf?: { n: number; has: (key: number, x: number, z: number, pad: number) => boolean };
  private ways() {
    if (this.waysOf?.n === this.paths.length) return this.waysOf;
    const cells = new Map<number, { x: number; z: number; r: number }[]>();
    for (const path of this.paths)
      for (const p of path.points) {
        const r = Math.ceil(path.width / 2 + 2);
        for (let i = -r; i <= r; i++)
          for (let j = -r; j <= r; j++) {
            const k = (Math.round(p.x) + i) * 4001 + Math.round(p.z) + j;
            if (!cells.has(k)) cells.set(k, []);
            cells.get(k)!.push({ x: p.x, z: p.z, r: path.width / 2 });
          }
      }
    return (this.waysOf = {
      n: this.paths.length,
      has: (k, x, z, pad) => !!cells.get(k)?.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + pad),
    });
  }

  trees(trees: Tree[]) {
    const r = random(4111 + this.planted.length);
    for (const t of trees) {
      const kind = t.kind ?? 'broadleaf',
        tall = { spruce: 11, broadleaf: 8.5, blossom: 6, bush: 1.6, shrub: 1.1 }[kind];
      let h = t.h ?? tall * (0.72 + r() * 0.56),
        w = t.w ?? h * ({ spruce: 1.05, broadleaf: 1.08, blossom: 1.15, bush: 1.35, shrub: 1.5 }[kind] * (0.9 + r() * 0.25));
      const y = t.y ?? this.surveyed.at(t.x, t.z) - 0.05;
      // Trim a crown that would reach into the space of a train, or leave the tree out.
      const reach = { spruce: 0.31, broadleaf: 0.46, blossom: 0.62, bush: 0.6, shrub: 0.7 }[kind],
        hit = this.view.near(t.x, t.z, 18);
      if (hit && !t.tall && y < hit.y + 3) {
        // Next to the line, trees stay below the view of the camera that follows the train.
        const room = (hit.y + 2.2 + 0.42 * hit.distance - y) / h;
        if (room < 0.25) continue;
        if (room < 1) [h, w] = [h * room, w * Math.min(1, room * 1.15)];
      }
      if (hit && hit.y + 5 > y && hit.y < y + h) {
        const fits = (hit.distance - 2.05) / (w * reach);
        if (fits < 0.4) continue;
        if (fits < 1) {
          w *= fits;
          h = Math.min(h * Math.max(fits, 0.6), w * 2.1);
        }
      }
      // Hardly any of the crown reaches over the edge of the table.
      const inner = (this.view.edge(t.x, t.z) + 0.5) / (w * reach);
      if (inner < 0.35) continue;
      if (inner < 1) [h, w] = [h * Math.max(inner, 0.7), w * inner];
      this.planted.push({
        x: t.x,
        z: t.z,
        y,
        kind,
        h,
        w,
        turn: t.turn ?? r() * TAU,
        light: t.light ?? 0.82 + r() * 0.36,
        ...(t.color === undefined ? {} : { color: t.color }),
      });
      if (kind !== 'bush' && kind !== 'shrub') this.trunks.push({ x: t.x, y, z: t.z, w: h * 0.05, h, r: w * reach });
    }
  }
  grass(wish: GrassWish = {}) {
    const { amount = 7, height = 0.36, where, seed = 9 } = wish,
      paint = this.wish?.color;
    const area = 4 * this.view.half.x * this.view.half.z;
    const spots = this.scatter(Math.min(320_000, area * Math.min(12, amount)), {
      clear: 1.95,
      edge: 0.15,
      seed,
      where: (x, z, land) => (land.slope > 0.95 ? 0 : Number(where ? where(x, z, land) : 1)),
    });
    const r = random(seed * 31 + 5),
      land = this.surveyed;
    const tufts = spots.map((s): Tuft => {
      // Grass takes the color of the land under it unless you give one.
      const base = wish.color ?? (paint ? blend(paint(s.x, s.z, s), r() < 0.3 ? 0xb29c59 : 0x7c9042, 0.35) : 0x7e8d45);
      const [cr, cg, cb] = rgb(typeof base === 'function' ? base(s.x, s.z) : base),
        light = 0.8 + r() * 0.7,
        dry = r() * 0.16;
      const grown = height * (0.55 + 0.7 * r() ** 2) * (0.6 + 0.6 * noise(s.x * 0.8, s.z * 0.8));
      return {
        x: s.x,
        y: s.y,
        z: s.z,
        turn: s.turn,
        h: grown * (0.65 + 0.35 * smooth(1.9, 2.7, s.rail)),
        w: 0.72 + r() * 0.46,
        dx: (land.at(s.x + 0.4, s.z) - land.at(s.x - 0.4, s.z)) / 0.8,
        dz: (land.at(s.x, s.z + 0.4) - land.at(s.x, s.z - 0.4)) / 0.8,
        lean: (r() - 0.41) * 0.54,
        color: [(cr + dry * 0.5) * light, (cg + dry * 0.28) * light, cb * light],
      };
    });
    for (const patch of drawGrass(tufts)) this.root.add(patch);
  }
  // Copies of one small thing, such as a lantern, a rock or a parked car
  repeat(name: string, spots: Spot[], draw: (b: Batch) => void) {
    if (!spots.length) return;
    const b = new CheckedBatch();
    draw(b);
    const parts = b.build(new T.Group(), name).children as T.Mesh[];
    const place = new T.Object3D();
    // A few copies are cheaper to draw in one go, wherever they stand.
    for (const group of spots.length < 60 ? [spots] : regions(spots, 60))
      for (const part of parts) {
        const copies = new T.InstancedMesh(part.geometry, part.material, group.length);
        group.forEach((s, i) => {
          place.position.set(s.x, s.y ?? this.y(s.x, s.z), s.z);
          place.rotation.y = s.turn ?? 0;
          place.scale.setScalar(s.size ?? 1);
          place.updateMatrix();
          copies.setMatrixAt(i, place.matrix);
          if (s.color !== undefined) copies.setColorAt(i, ink.setRGB(...rgb(s.color)));
          else if (group.some((o) => o.color !== undefined)) copies.setColorAt(i, ink.set(0xffffff));
        });
        copies.castShadow = part.castShadow;
        copies.receiveShadow = part.receiveShadow;
        this.add(copies, name);
      }
  }
  rocks(spots: Spot[], color: Paint = 0x8b857a) {
    const skin = dress(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, flatShading: true }), {
      uniforms: { rockSnow: this.winter ? 1 : 0 },
      color: 'diffuseColor.rgb*=.62+.5*kFbm(kPos.xz*1.3+kPos.y)+.25*(kNoise(kPos.zy*7.)-.5)*kSeen(.14); diffuseColor.rgb*=.8+.24*kUp.y; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.83,.94),rockSnow*smoothstep(.12,.5,kUp.y+.3*(kNoise(kPos.xz*3.)-.5)));',
      normal: 'normal=kBump(normal,kNoise(kPos.xy*5.+kPos.z*3.)*.05*kSeen(.2),1.);',
    });
    const r = random(77);
    for (let k = 0; k < 3; k++) {
      const g = new T.IcosahedronGeometry(1, 1),
        at = g.getAttribute('position'),
        p = new T.Vector3();
      const lumps = Array.from({ length: 5 }, () => new T.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize());
      for (let i = 0; i < at.count; i++) {
        p.fromBufferAttribute(at, i);
        // Cut flat faces into the ball, so that it looks broken and not round.
        for (const cut of lumps) p.addScaledVector(cut, -Math.max(0, p.dot(cut) - 0.62));
        at.setXYZ(i, p.x * 1.1, p.y * 0.72 + 0.12, p.z * 0.86);
      }
      g.computeVertexNormals();
      this.repeat(
        'Rocks',
        spots.filter((_, i) => i % 3 === k),
        (b) => b.add(g, hex(color), [0, 0, 0], [1, 1, 1], skin),
      );
    }
  }

  road(path: Path, wish: RoadWish = {}) {
    this.paths.push(path);
    road(this.root, this.view, this.surveyed, path, wish);
  }
  water(shape: [number, number][] | Path, wish: WaterWish) {
    const { mesh, outline } = water(shape, wish, this.view, this.surveyed);
    this.pools.push({ outline, y: wish.y });
    return this.add(mesh);
  }
  fence(path: Path | [number, number][], wish: FenceWish = {}) {
    fence(this.batch('Fence'), this.surveyed, Array.isArray(path) ? pathOf(path, 0.4) : path, wish);
  }
  platform(place: string | Place, wish: PlatformWish = {}) {
    const deck = platform(this.batch('Platform'), typeof place === 'string' ? this.place(place) : place, wish);
    this.decks.push({ x: deck.x, y: deck.y, z: deck.z, width: deck.width, depth: deck.depth, turn: deck.turn });
    this.land?.clear(deck);
    return deck;
  }
  wires(wish: WiresWish = {}) {
    this.fixtures.push(
      ...wires(this.batch('Overhead line'), this.view, this.surveyed, wish, (x, z, r) => this.occupied(x, z, r)),
    );
  }
  // A platform, quay or square that you draw yourself. People and buildings stand on it.
  deck({ x, z, y, width, depth, turn = 0 }: { x: number; z: number; y: number; width: number; depth: number; turn?: number }) {
    const deck = { x, y, z, width, depth, turn };
    if (!Object.values(deck).every(Number.isFinite)) throw Error('A deck needs x, z, y, width and depth.');
    this.decks.push(deck);
    this.land?.clear(deck);
  }
  // A light that switches on in the evening
  lamp(at: V, wish: { color?: Paint; halo?: number; pool?: number } = {}) {
    if (this.lamps.length >= 64) {
      this.notes.add('Only the first 64 lamps light up. Use kit.glow for more.');
      return;
    }
    this.lamps.push({ at, color: hex(wish.color ?? 0xffc27a), halo: wish.halo ?? 2.2, pool: wish.pool ?? 5 });
  }
  // Something that nobody can build on, such as a mast
  block(x: number, z: number, r: number) {
    this.fixtures.push({ x, z, r });
  }
  rails(style: TrackStyle) {
    this.style = { ...this.style, ...style };
  }

  complete() {
    if (this.wish) this.root.add(this.surveyed.draw(this.view, this.wish));
    if (this.planted.length) for (const mesh of drawTrees(this.planted, this.winter)) this.root.add(mesh);
    this.settle();
  }
  // Track that a hill hides from the front of the table, outside tunnels
  private hidden() {
    const land = this.surveyed;
    for (const line of this.track.lines) {
      const spots: { x: number; z: number }[] = [];
      for (let s = 0; s <= line.length; s += 2) {
        const p = line.at(s);
        if (land.at(p.x, p.z) > p.y + 3) continue;
        for (let d = 2; d < 45 && this.view.edge(p.x, p.z + d) > 0; d++)
          if (land.at(p.x, p.z + d) - p.y - 2.4 > d) {
            spots.push(p);
            break;
          }
      }
      if (spots.length < 6) continue;
      const mid = spots[spots.length >> 1];
      this.notes.add(
        'The land hides ' + spots.length * 2 + ' m of track from people at the front, around x ' + round(mid.x) + ', z ' + round(mid.z) +
          '. Lower the land in front of it, or cover it with a tunnel.',
      );
    }
  }
  // What is in the way of trains, or hangs off the table
  inspect() {
    if (this.made) this.hidden();
    const problems: string[] = [];
    const at = (x: number, z: number) => 'x ' + round(x) + ', z ' + round(z);
    for (const o of this.taken) {
      const person = Math.max(o.w, o.d) < 2.2,
        need = person ? 1.83 : 2.55;
      const c = Math.cos(o.turn),
        s = Math.sin(o.turn);
      let close = Infinity,
        out = false,
        low = Infinity,
        high = -Infinity,
        wet = false;
      const nx = Math.max(1, Math.ceil(o.w)),
        nz = Math.max(1, Math.ceil(o.d));
      for (let i = 0; i <= nx; i++)
        for (let j = 0; j <= nz; j++) {
          const u = (i / nx - 0.5) * o.w,
            v = (j / nz - 0.5) * o.d,
            x = o.x + c * u + s * v,
            z = o.z - s * u + c * v;
          if (this.view.edge(x, z) < (person ? 0.08 : 0.72)) out = true;
          const hit = this.view.near(x, z, 6);
          // A deck that carries the track high above leaves room below it.
          if (hit && hit.y < o.y + 9) close = Math.min(close, hit.distance);
          const y = this.y(x, z);
          low = Math.min(low, y);
          high = Math.max(high, y);
          if (this.pools.some((p) => y < p.y - 0.05 && inside(p.outline, x, z))) wet = true;
        }
      if (out) problems.push(o.name + ' at ' + at(o.x, o.z) + ' hangs over the edge of the table.');
      if (close < need)
        problems.push(o.name + ' at ' + at(o.x, o.z) + ' is ' + round(close) + ' m from a track. It needs ' + need + ' m.');
      if (wet) problems.push(o.name + ' at ' + at(o.x, o.z) + ' stands in the water.');
      if (!person && high - low > 0.7) {
        const own = this.wish?.level?.some((l) => !('points' in l) && Math.hypot(l.x - o.x, l.z - o.z) < 0.5);
        problems.push(
          o.name + ' at ' + at(o.x, o.z) + ' stands on a slope of ' + round(high - low) + ' m. ' +
            (own
              ? 'Its plot is in "level", so something else shapes the land there: a later plot or path at another height, or the bank of a track. Move them apart, or give both the same y.'
              : 'Add its plot to "level" in kit.ground.'),
        );
      }
    }
    for (let i = 0; i < this.taken.length; i++)
      for (let j = i + 1; j < this.taken.length; j++) {
        const a = this.taken[i],
          b = this.taken[j];
        if (Math.hypot(a.x - b.x, a.z - b.z) > Math.hypot(a.w, a.d) / 2 + Math.hypot(b.w, b.d) / 2) continue;
        if (overlap(a, b)) problems.push(a.name + ' and ' + b.name + ' overlap at ' + at(b.x, b.z) + '.');
      }
    return problems;
  }
}
function within(o: { x: number; z: number; turn: number }, w: number, d: number, x: number, z: number, pad: number) {
  const u = x - o.x,
    v = z - o.z,
    reach = (w + d) / 2 + 2 * pad;
  if (Math.abs(u) > reach || Math.abs(v) > reach) return false;
  const c = Math.cos(o.turn),
    s = Math.sin(o.turn);
  return Math.abs(u * c - v * s) < w / 2 + pad && Math.abs(u * s + v * c) < d / 2 + pad;
}
function overlap(a: Taken, b: Taken) {
  // Sample the smaller one's floor.
  const [big, small] = a.w * a.d > b.w * b.d ? [a, b] : [b, a];
  const c = Math.cos(small.turn),
    s = Math.sin(small.turn);
  for (let i = 0; i <= 6; i++)
    for (let j = 0; j <= 6; j++) {
      const u = (i / 6 - 0.5) * small.w,
        v = (j / 6 - 0.5) * small.d;
      if (within(big, big.w, big.d, small.x + c * u + s * v, small.z - s * u + c * v, -0.05)) return true;
    }
  return false;
}

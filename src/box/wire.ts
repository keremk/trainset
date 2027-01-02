// Scenery is built in an isolated box and crosses to the page as plain data. This file
// describes that data and writes it. src/made/unpack.ts checks and reads it.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { SeasonKind } from '../render/season-kinds.ts';
import type { Spot } from '../track/design.ts';
import type { TurntableLook } from '../track/pit.ts';
import type { PiecePlan } from '../project/format.ts';
import type { ModelInfo, Slot } from '../catalog/info.ts';
import type { Way } from './ground.ts';
import type { Drift } from '../motion/drift.ts';
import type { Motion, Travel } from '../motion/motions.ts';

export type Numbers = Float32Array | Uint32Array | Uint16Array | Uint8Array | Int8Array | Int16Array | Int32Array;
export interface WireAttribute {
  array: Numbers;
  size: number;
  normalized: boolean;
  // Set for one value per copy instead of one per corner
  each?: number;
}
export interface WireGeometry {
  attributes: Record<string, WireAttribute>;
  index?: Uint32Array | Uint16Array;
  groups: { start: number; count: number; materialIndex: number }[];
}
export interface WireTexture {
  width: number;
  height: number;
  data: Numbers | Uint8ClampedArray;
  painted: boolean;
  settings: Record<string, string | number | boolean>;
  repeat: number[];
  offset: number[];
}
export type WireValue =
  | { list: WireValue[] }
  | { texture: number }
  | { color: number[] }
  | { vector: number[] }
  | { matrix: number[] }
  | { number: number | boolean }
  // A value that the page keeps up to date
  | { live: (typeof lives)[number] };
export const lives = ['time', 'night', 'wind', 'trains'] as const;
export interface WireMaterial {
  type: string;
  // A finish that the app already has
  shared?: string;
  settings: Record<string, number | boolean>;
  color?: number[];
  emissive?: number[];
  normalScale?: number[];
  maps: Record<string, number>;
  defines?: Record<string, string | number | boolean>;
  shader?: { vertex: string; fragment: string; uniforms: Record<string, WireValue> };
  // How strongly it shines by day and in the evening
  night?: [number, number];
  // What the season of the table does to it
  season?: SeasonKind;
}
export const moves = ['turn', 'circle', 'slide', 'link'] as const;
export interface Moving {
  // Middle of the axle, seen from the side
  x: number;
  y: number;
  // Of the wheel, which sets how fast it goes round
  radius: number;
  does: (typeof moves)[number];
  // Length of the crank, and its angle at the start
  crank: number;
  phase: number;
  // Of the rod between crank and piston
  length: number;
  // How far the piston lies above the axle
  rise: number;
}
// The truck that carries a part: 1 in front, -1 behind
export type Truck = 1 | -1;
export interface WireMesh {
  name: string;
  geometry: number;
  material: number | number[];
  depth?: number;
  matrix: number[];
  casts: boolean;
  receives: boolean;
  order: number;
  copies?: { count: number; matrices: WireAttribute; colors?: WireAttribute };
  // Plants give way when the owner puts a building on them.
  plants?: boolean;
  // Drawn more thinly from this many metres away
  fade?: number;
  moving?: Moving;
  truck?: Truck;
  // The list of motions that its corners belong to. Meshes of the same copies share a herd.
  rig?: number;
  herd?: number;
}
export interface Wired {
  geometries: WireGeometry[];
  textures: WireTexture[];
  materials: WireMaterial[];
  meshes: WireMesh[];
  rigs: Motion[][];
  // Snow, petals and smoke
  drifts: Drift[];
}

export type { ModelInfo };
export interface PlacedModel {
  id: string;
  model: string;
  x: number;
  y: number;
  z: number;
  turn: number;
  color?: number;
  // The other painted parts
  paints?: Partial<Record<Slot, number>>;
  walk?: Travel;
}
export interface TrackStyle {
  ballast?: number;
  sleepers?: number;
  deck?: number;
  piers?: 'stone' | 'concrete' | 'none';
  turntable?: TurntableLook;
}
export interface Surveyed {
  // Heights and distances to the nearest rail on a grid that starts at the back left corner
  cell: number;
  columns: number;
  rows: number;
  heights: Float32Array;
  lowest: number;
}
export interface Deck {
  x: number;
  z: number;
  width: number;
  depth: number;
  turn: number;
  y: number;
}
export interface Lamp {
  at: [number, number, number];
  color: number;
  halo: number;
  pool: number;
}
// A tree: its foot, and how wide the trunk and the crown are
export interface Trunk {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  r: number;
}
export interface Report {
  notes: string[];
  problems: string[];
  milliseconds: number;
  pace: number;
  drawn: { calls: number; triangles: number; megabytes: number };
}
export interface Pack {
  scene: Wired;
  models: Record<string, { info: ModelInfo; body: Wired }>;
  placed: PlacedModel[];
  ground?: Surveyed;
  decks: Deck[];
  fixtures: { x: number; z: number; r: number }[];
  trunks: Trunk[];
  // Water, where nothing can stand
  water: { outline: [number, number][]; y: number }[];
  // Roads lie on top of the land.
  roads: Way[];
  lamps: Lamp[];
  track: TrackStyle;
  report: Report;
}
// What the page sends into the box, and what comes out
export interface Order {
  plan: PiecePlan;
  places: Spot[];
  files: Record<string, string>;
  // Leave out the search for faults, which only an author reads. It takes half a second.
  unchecked?: boolean;
}
// "slower" says how many times slower than usual the computer ran the box, if that matters.
export type Outcome = ({ pack: Pack } | { error: string; file?: string; line?: number; notes: string[] }) & { slower?: number };

export const settings = [
  'roughness',
  'metalness',
  'emissiveIntensity',
  'envMapIntensity',
  'bumpScale',
  'transparent',
  'opacity',
  'alphaTest',
  'alphaHash',
  'side',
  'shadowSide',
  'depthWrite',
  'depthTest',
  'vertexColors',
  'flatShading',
  'polygonOffset',
  'polygonOffsetFactor',
  'polygonOffsetUnits',
  'blending',
  'blendSrc',
  'blendDst',
  'blendEquation',
  'blendSrcAlpha',
  'blendDstAlpha',
  'blendEquationAlpha',
  'premultipliedAlpha',
  'alphaToCoverage',
  'forceSinglePass',
  'dithering',
  'fog',
  'toneMapped',
  'clearcoat',
  'clearcoatRoughness',
  'sheen',
  'sheenRoughness',
  'depthPacking',
];
export const maps = ['map', 'normalMap', 'bumpMap', 'roughnessMap', 'metalnessMap', 'alphaMap', 'emissiveMap', 'aoMap'];
const textureSettings = [
  'colorSpace',
  'wrapS',
  'wrapT',
  'anisotropy',
  'format',
  'type',
  'magFilter',
  'minFilter',
  'generateMipmaps',
  'flipY',
  'premultiplyAlpha',
  'unpackAlignment',
];
const shaders: Record<string, { vertexShader: string; fragmentShader: string }> = {
  MeshStandardMaterial: T.ShaderLib.standard,
  MeshPhysicalMaterial: T.ShaderLib.physical,
  MeshLambertMaterial: T.ShaderLib.lambert,
  MeshBasicMaterial: T.ShaderLib.basic,
  MeshDepthMaterial: T.ShaderLib.depth,
};

export interface Live extends Record<(typeof lives)[number], T.IUniform> {
  shared: Pick<Map<T.Material, string>, 'get'>;
}

export function finite(g: T.BufferGeometry) {
  const { array } = g.getAttribute('position');
  for (let i = 0; i < array.length; i++) if (!Number.isFinite(array[i])) return false;
  return true;
}
// The name of a mesh whose corners or place are no numbers
export function broken(root: T.Object3D) {
  let name: string | undefined;
  root.updateMatrixWorld(true);
  root.traverseVisible((o) => {
    if (name !== undefined || !(o instanceof T.Mesh) || !o.geometry.getAttribute('position')) return;
    const own = o instanceof T.InstancedMesh ? o.instanceMatrix.array.subarray(0, o.count * 16) : [];
    if (!finite(o.geometry) || ![...o.matrixWorld.elements].every(Number.isFinite) || !own.every(Number.isFinite))
      name = o.name || o.parent?.name || 'A mesh';
  });
  return name;
}

// Join small static meshes with the same finish. Regions stay apart, so that the
// camera can still skip the ones behind it.
export function tidy(root: T.Object3D, region = 60) {
  root.updateMatrixWorld(true);
  const bins = new Map<string, T.Mesh[]>(),
    keep: T.Mesh[] = [];
  const ids = new Map<unknown, number>();
  const id = (o: unknown) => ids.get(o) ?? (ids.set(o, ids.size), ids.size - 1);
  const center = new T.Vector3();
  root.traverseVisible((o) => {
    if (!(o instanceof T.Mesh)) return;
    const g: T.BufferGeometry = o.geometry;
    const count = g.getAttribute('position')?.count ?? 0;
    if (
      o instanceof T.InstancedMesh ||
      Array.isArray(o.material) ||
      o.customDepthMaterial ||
      o.userData.moving ||
      o.userData.carrier ||
      count > 30_000 ||
      o.matrixWorld.determinant() < 0 ||
      Object.values(g.attributes).some((a) => a instanceof T.InterleavedBufferAttribute)
    )
      return void keep.push(o);
    if (!g.boundingSphere) g.computeBoundingSphere();
    center.copy(g.boundingSphere!.center).applyMatrix4(o.matrixWorld);
    const kind = Object.entries(g.attributes)
      .map(([name, a]) => name + a.itemSize + (a as T.BufferAttribute).array.constructor.name + a.normalized)
      .sort();
    const key = [
      id(o.material),
      o.castShadow,
      o.receiveShadow,
      o.renderOrder,
      !!g.index,
      // What moves can be anywhere, so it stays together.
      ...(g.userData.motions ? [id(g.userData.motions)] : [Math.floor(center.x / region), Math.floor(center.z / region)]),
      ...kind,
    ].join('|');
    const bin = bins.get(key);
    if (bin) bin.push(o);
    else bins.set(key, [o]);
  });
  const out = new T.Group();
  const flat = (o: T.Mesh) => {
    o.matrix.copy(o.matrixWorld);
    o.matrixAutoUpdate = false;
    return o;
  };
  const named = new Map(keep.map((o) => [o, o.name || o.parent?.name || '']));
  for (const o of keep) {
    const name = named.get(o)!;
    out.add(flat(o));
    o.name = name;
  }
  for (const bin of bins.values()) {
    const [first] = bin,
      name = first.name || first.parent?.name || '';
    if (bin.length === 1) {
      out.add(flat(first));
      first.name = name;
      continue;
    }
    const merged = mergeGeometries(bin.map((o) => o.geometry.clone().applyMatrix4(o.matrixWorld)));
    if (!merged) {
      for (const o of bin) out.add(flat(o));
      continue;
    }
    const mesh = new T.Mesh(merged, first.material);
    Object.assign(mesh, {
      name: [...new Set(bin.map((o) => o.name || o.parent?.name).filter(Boolean))].slice(0, 3).join(', '),
      castShadow: first.castShadow,
      receiveShadow: first.receiveShadow,
      renderOrder: first.renderOrder,
    });
    if (first.geometry.userData.motions) merged.userData.motions = first.geometry.userData.motions;
    out.add(mesh);
  }
  out.updateMatrixWorld(true);
  return out;
}

// Store bounded vertex data at half the size. WebGL expands the normal
// and linear RGB channels on read, as do BufferAttribute's accessors.
// 16 bits retain every sRGB paint swatch, including the darkest shades.
// Leave extended ranges, cloth displacements and custom attributes alone.
function compact(name: string, a: T.BufferAttribute): WireAttribute | undefined {
  const { array, itemSize: size } = a;
  if (!(array instanceof Float32Array) || a.normalized || a instanceof T.InstancedBufferAttribute) return;
  if (name === 'mover' && size === 4) {
    for (let i = 0; i < array.length; i += 4) {
      if (!Number.isInteger(array[i]) || array[i] < -1 || array[i] > 32767 ||
        array[i + 1] !== 0 || array[i + 2] !== 0 || array[i + 3] !== 0) return;
    }
    return { array: new Int16Array(array), size, normalized: false };
  }
  if (size !== 3 || (name !== 'normal' && name !== 'color')) return;
  const signed = name === 'normal', low = signed ? -1 : 0, scale = signed ? 32767 : 65535;
  const values = signed ? new Int16Array(array.length) : new Uint16Array(array.length);
  for (let i = 0; i < array.length; i++) {
    const value = array[i];
    if (!(value >= low && value <= 1)) return;
    values[i] = Math.round(value * scale);
  }
  return { array: values, size, normalized: true };
}

export function wire(root: T.Object3D, live: Live, transfers: Set<ArrayBuffer>, notes: Set<string>, drifts: Drift[] = []): Wired {
  const out: Wired = { geometries: [], textures: [], materials: [], meshes: [], rigs: [], drifts };
  const rigs = new Map<unknown, number>(),
    herds = new Map<unknown, number>();
  const numbered = (known: Map<unknown, number>, o: unknown) => known.get(o) ?? (known.set(o, known.size), known.size - 1);
  const geometries = new Map<T.BufferGeometry, number>(),
    materials = new Map<T.Material, number>(),
    textures = new Map<T.Texture, number>();
  const copy = <A extends Numbers | Uint8ClampedArray>(array: A): A => {
    const v = array.slice() as A;
    transfers.add(v.buffer as ArrayBuffer);
    return v;
  };
  const attribute = (a: T.BufferAttribute): WireAttribute => ({
    array: copy(a.array as Numbers),
    size: a.itemSize,
    normalized: a.normalized,
    ...(a instanceof T.InstancedBufferAttribute ? { each: a.meshPerAttribute } : {}),
  });
  function texture(t: T.Texture) {
    const known = textures.get(t);
    if (known !== undefined) return known;
    const image = t.image as { data?: Numbers; width: number; height: number } & Partial<OffscreenCanvas>;
    const { width, height } = image;
    const data = image.data
      ? copy(image.data)
      : copy((image.getContext!('2d') as OffscreenCanvasRenderingContext2D).getImageData(0, 0, width, height).data);
    const index =
      out.textures.push({
        width,
        height,
        data,
        painted: !image.data,
        settings: Object.fromEntries(
          textureSettings.map((key) => [key, t[key as keyof T.Texture] as string | number | boolean]),
        ),
        repeat: t.repeat.toArray(),
        offset: t.offset.toArray(),
      }) - 1;
    textures.set(t, index);
    return index;
  }
  const value = (v: unknown, name: string): WireValue => {
    if (Array.isArray(v)) return { list: v.map((x) => value(x, name)) };
    if (v instanceof T.Texture) return { texture: texture(v) };
    if (v instanceof T.Color) return { color: v.toArray() };
    if (v instanceof T.Vector2 || v instanceof T.Vector3 || v instanceof T.Vector4) return { vector: v.toArray() };
    if (v instanceof T.Matrix3 || v instanceof T.Matrix4) return { matrix: v.toArray() };
    if (typeof v === 'number' || typeof v === 'boolean') return { number: v };
    notes.add('The shader value ' + name + ' has a type that is not supported, so it is 0.');
    return { number: 0 };
  };
  function material(m: T.Material): number {
    const known = materials.get(m);
    if (known !== undefined) return known;
    const lib = shaders[m.type];
    if (!lib) throw Error('Use a MeshStandardMaterial instead of ' + m.type + '.');
    const all = m as unknown as Record<string, unknown>;
    const o: WireMaterial = {
      type: m.type,
      settings: Object.fromEntries(
        settings
          .filter((key) => typeof all[key] === 'number' || typeof all[key] === 'boolean')
          .map((key) => [key, all[key] as number | boolean]),
      ),
      maps: {},
    };
    const shared = live.shared.get(m);
    if (shared) o.shared = shared;
    else {
      if (all.color instanceof T.Color) o.color = all.color.toArray();
      if (all.emissive instanceof T.Color) o.emissive = all.emissive.toArray();
      if (all.normalScale instanceof T.Vector2) o.normalScale = all.normalScale.toArray();
      for (const key of maps) if (all[key] instanceof T.Texture) o.maps[key] = texture(all[key]);
      if (all.defines) o.defines = all.defines as WireMaterial['defines'];
      if (m.userData.season) o.season = m.userData.season as SeasonKind;
      if (Array.isArray(m.userData.night)) o.night = m.userData.night as [number, number];
      const shader = {
        uniforms: {} as Record<string, T.IUniform>,
        vertexShader: lib.vertexShader,
        fragmentShader: lib.fragmentShader,
      };
      m.onBeforeCompile(shader as unknown as T.WebGLProgramParametersWithUniforms, null as unknown as T.WebGLRenderer);
      if (
        shader.vertexShader !== lib.vertexShader ||
        shader.fragmentShader !== lib.fragmentShader ||
        Object.keys(shader.uniforms).length
      )
        o.shader = {
          vertex: shader.vertexShader,
          fragment: shader.fragmentShader,
          uniforms: Object.fromEntries(
            Object.entries(shader.uniforms).map(([name, uniform]) => [
              name,
              lives.some((key) => live[key] === uniform)
                ? { live: lives.find((key) => live[key] === uniform)! }
                : value(uniform.value, name),
            ]),
          ),
        };
    }
    const index = out.materials.push(o) - 1;
    materials.set(m, index);
    return index;
  }
  function geometry(g: T.BufferGeometry) {
    const known = geometries.get(g);
    if (known !== undefined) return known;
    const attributes: Record<string, WireAttribute> = {};
    for (const [name, a] of Object.entries(g.attributes)) {
      const source = a instanceof T.InterleavedBufferAttribute ? a.clone() : a;
      const packed = compact(name, source);
      if (packed) transfers.add(packed.array.buffer as ArrayBuffer);
      attributes[name] = packed ?? attribute(source);
    }
    const index =
      out.geometries.push({
        attributes,
        ...(g.index ? { index: copy(g.index.array as Uint32Array) } : {}),
        groups: g.groups.map(({ start, count, materialIndex }) => ({ start, count, materialIndex: materialIndex ?? 0 })),
      }) - 1;
    geometries.set(g, index);
    return index;
  }
  root.updateMatrixWorld(true);
  root.traverseVisible((o) => {
    if (!(o instanceof T.Mesh)) {
      if (!(o instanceof T.Group || o instanceof T.Scene || o.type === 'Object3D'))
        notes.add(o.type + ' objects are left out. Use meshes, and kit.lamp for lights.');
      return;
    }
    const g: T.BufferGeometry = o.geometry;
    if (!g.getAttribute('position')?.count) return;
    out.meshes.push({
      name: o.name || o.parent?.name || '',
      geometry: geometry(g),
      material: Array.isArray(o.material) ? o.material.map(material) : material(o.material),
      ...(o.customDepthMaterial ? { depth: material(o.customDepthMaterial) } : {}),
      matrix: o.matrixWorld.toArray(),
      casts: o.castShadow,
      receives: o.receiveShadow,
      order: o.renderOrder,
      ...(o instanceof T.InstancedMesh
        ? {
            copies: {
              count: o.count,
              matrices: attribute(o.instanceMatrix),
              ...(o.instanceColor ? { colors: attribute(o.instanceColor) } : {}),
            },
          }
        : {}),
      ...(o.userData.plants ? { plants: true } : {}),
      ...(o.userData.fade ? { fade: o.userData.fade as number } : {}),
      ...(o.userData.moving ? { moving: o.userData.moving as Moving } : {}),
      ...(o.userData.carrier ? { truck: o.userData.carrier as Truck } : {}),
      ...(g.userData.motions && g.getAttribute('mover')
        ? {
            rig: numbered(rigs, g.userData.motions),
            ...(o.userData.herd ? { herd: numbered(herds, o.userData.herd) } : {}),
          }
        : {}),
    });
  });
  out.rigs = [...rigs.keys()] as Motion[][];
  return out;
}

export interface Weight {
  name: string;
  calls: number;
  triangles: number;
}
// What the parts cost to draw. The names are those of models, and of meshes in the scenery. The app
// draws all copies of a model together, so a crowd takes no more calls than one person.
export function weigh(scene: Wired, models: { name: string; body: Wired; copies: number }[]) {
  const by = new Map<string, Weight>();
  let bytes = 0;
  const add = (part: Wired, copies: number, own?: string) => {
    for (const g of part.geometries) {
      for (const a of Object.values(g.attributes)) bytes += a.array.byteLength;
      bytes += g.index?.byteLength ?? 0;
    }
    for (const t of part.textures) bytes += t.width * t.height * 4 * 1.33;
    for (const m of part.meshes) {
      const g = part.geometries[m.geometry],
        name = own ?? (m.name || 'Without a name'),
        corners = g.index?.length ?? g.attributes.position.array.length / 3;
      let w = by.get(name);
      if (!w) by.set(name, (w = { name, calls: 0, triangles: 0 }));
      w.calls += copies && (Array.isArray(m.material) ? m.material.length : 1);
      w.triangles += (corners / 3) * (m.copies?.count ?? 1) * copies;
    }
  };
  add(scene, 1);
  for (const { name, body, copies } of models) add(body, copies, copies > 1 ? copies + ' × ' + name : name);
  const parts = [...by.values()].filter((w) => w.calls);
  const sum = (key: 'calls' | 'triangles') => parts.reduce((all, w) => all + w[key], 0);
  return { calls: sum('calls'), triangles: Math.round(sum('triangles')), megabytes: Math.round(bytes / 1e6), parts };
}

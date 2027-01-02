// Turn the box's plain data into meshes. The box ran code from outside, so nothing in this
// data is trusted: unknown kinds are refused, and sizes and numbers are checked.
import * as T from 'three';
import { finishes } from '../box/finishes.ts';
import { seasonKinds } from '../render/season-kinds.ts';
import { conditions, endings, joints, kinds as motions, roams, stepKeys, travelTag, type Motion, type Travel } from '../motion/motions.ts';
import { drifts, pieces, type Drift } from '../motion/drift.ts';
import { lives, maps, moves, settings, type Live, type Moving, type Numbers, type Wired, type WireAttribute, type WireMaterial, type WireValue } from '../box/wire.ts';

export interface Lit {
  material: T.MeshStandardMaterial;
  day: number;
  evening: number;
}
export interface Unpacked {
  root: T.Group;
  lit: Lit[];
  plants: T.InstancedMesh[];
  // Drawn more thinly from a distance
  fading: { mesh: T.InstancedMesh; from: number }[];
  drifts: Drift[];
}
export class Budget {
  bytes = 900e6;
  meshes = 6000;
  copies = 1_200_000;
  parts = 6000;
  spend(kind: 'bytes' | 'meshes' | 'copies' | 'parts', amount: number) {
    if (!(amount >= 0) || (this[kind] -= amount) < 0) throw Error('The scenery is too large for a browser.');
  }
}
const refuse = (what: string): never => {
  throw Error('The scenery has a bad ' + what + '.');
};
const list = <V>(v: V[] | undefined, most: number, what: string): V[] =>
  Array.isArray(v) && v.length <= most ? v : refuse(what);
const count = (v: unknown, most: number, what: string) =>
  Number.isInteger(v) && (v as number) >= 0 && (v as number) <= most ? (v as number) : refuse(what);
const real = (v: unknown, what: string) => (typeof v === 'number' && Number.isFinite(v) ? v : refuse(what));
const reals = (v: unknown, size: number, what: string) =>
  Array.isArray(v) && v.length === size && v.every((n) => typeof n === 'number' && Number.isFinite(n)) ? (v as number[]) : refuse(what);
const word = /^[A-Za-z_]\w{0,60}$/;

const kinds = {
  MeshStandardMaterial: T.MeshStandardMaterial,
  MeshPhysicalMaterial: T.MeshPhysicalMaterial,
  MeshLambertMaterial: T.MeshLambertMaterial,
  MeshBasicMaterial: T.MeshBasicMaterial,
  MeshDepthMaterial: T.MeshDepthMaterial,
};
const formats = new Set<number>([T.RGBAFormat, T.RGFormat, T.RedFormat]);
const types = new Set<number>([T.UnsignedByteType, T.HalfFloatType, T.FloatType]);
const channels: Record<number, number> = { [T.RGBAFormat]: 4, [T.RGFormat]: 2, [T.RedFormat]: 1 };

// Somewhere to go, with every number checked
export function readTravel(o: Travel): Travel {
  const { path, tag, length, speed, ends, wait, ease, face, tilt, lean, look = 0.7, reverse, start, pace } = o ?? {};
  if (!(path instanceof Float32Array) || path.length < 6 || path.length % 3 || path.length > 13_000 || !path.every(Number.isFinite))
    return refuse('path');
  if (!endings.includes(ends) || (tag !== undefined && !travelTag(tag))) refuse('path');
  reals([length, speed, wait, lean, start, look], 6, 'path');
  if (look < 0.05 || look > 50) refuse('path');
  if (length < 0.01 || length > 1e5 || !speed || Math.abs(speed) > 60 || wait < 0) refuse('path');
  return { ...(tag ? { tag } : {}), path, length, speed, ends, wait, ease: !!ease, face: !!face, tilt: !!tilt, lean, look, reverse: ends === 'back' && !!reverse, start, pace: !!pace };
}
function readMotions(items: Motion[]): Motion[] {
  return list(items, 2000, 'motion').map((o, i): Motion => {
    if (!motions.includes(o.does)) refuse('motion');
    if (!Number.isInteger(o.inside) || o.inside < -1 || o.inside >= i) refuse('motion');
    if (o.when !== undefined && !conditions.includes(o.when)) refuse('motion');
    if (o.does === 'step' && !joints.includes(o.joint!)) refuse('motion');
    if (o.does === 'step' && o.joint === 'steer' && (o.stride > 20 || !roams(items, i))) refuse('motion');
    const keyed = o.does === 'step' && o.joint === 'cycle';
    if (keyed && !stepKeys(o.keys)) refuse('motion');
    reals([o.angle, o.seconds, o.start, o.reach, o.side, o.stride, o.ripple], 7, 'motion');
    if (Math.abs(o.seconds) < 0.04 || (o.does === 'step' && o.stride < 0.1) || o.ripple < 0.01 || o.ripple > 200) refuse('motion');
    if (o.does === 'pulse' || o.duration !== undefined) {
      const duration = real(o.duration, 'motion');
      if (duration <= 0 || duration > Math.abs(o.seconds)) refuse('motion');
    }
    return {
      does: o.does,
      inside: o.inside,
      at: reals(o.at, 3, 'motion') as Motion['at'],
      axis: reals(o.axis, 3, 'motion') as Motion['axis'],
      by: reals(o.by, 3, 'motion') as Motion['by'],
      angle: o.angle,
      ...(keyed ? { keys: o.keys } : {}),
      seconds: o.seconds,
      ...(o.duration !== undefined ? { duration: o.duration } : {}),
      start: o.start,
      reach: o.reach,
      side: o.side < 0 ? -1 : 1,
      stride: o.stride,
      ripple: o.ripple,
      ...(o.when ? { when: o.when } : {}),
      ...(o.spot ? { spot: reals(o.spot, 2, 'motion') as [number, number] } : {}),
      ...(o.does === 'step' ? { joint: o.joint } : {}),
      ...(o.does === 'travel' ? { travel: readTravel(o.travel!) } : {}),
    };
  });
}
function readDrifts(items: Drift[]): Drift[] {
  let all = 0;
  return list(items, 40, 'weather').map((o): Drift => {
    if (!drifts.includes(o.does) || !(o.points instanceof Float32Array) || o.points.length % 4 || !o.points.every(Number.isFinite))
      return refuse('weather');
    all += o.points.length / 4;
    if (all > pieces.all + pieces.snow) refuse('weather');
    const [size, seconds, drift, height, reach, gusts] = reals([o.size, o.seconds, o.drift, o.height, o.reach, o.gusts], 6, 'weather');
    return {
      does: o.does,
      name: String(o.name).slice(0, 80),
      color: Math.min(0xffffff, count(o.color, 0xffffff, 'weather')),
      points: o.points,
      size: Math.min(20, Math.max(0, size)),
      seconds: Math.max(0.1, Math.abs(seconds)),
      drift: Math.min(60, Math.max(-60, drift)),
      height: Math.min(60, Math.max(0, height)),
      reach: Math.min(60, Math.max(0, reach)),
      gusts: Math.min(1, Math.max(0, gusts)),
    };
  });
}

let serial = 0;
const programs = new Map<string, number>();
export function unpack(wired: Wired, live: Omit<Live, 'shared'>, budget: Budget): Unpacked {
  const out: Unpacked = { root: new T.Group(), lit: [], plants: [], fading: [], drifts: readDrifts(wired.drifts) };
  const rigs = list(wired.rigs, 4000, 'motion').map((o) => {
    budget.spend('parts', o.length);
    return readMotions(o);
  });
  const herds = new Map<number, object>();

  const attribute = (a: WireAttribute, what: string): T.BufferAttribute => {
    const { array } = a;
    if (!ArrayBuffer.isView(array) || array instanceof DataView) return refuse(what);
    count(a.size, 16, what);
    budget.spend('bytes', array.byteLength);
    if (!a.size || array.length % a.size) return refuse(what);
    return a.each !== undefined
      ? new T.InstancedBufferAttribute(array, a.size, !!a.normalized, Math.max(1, count(a.each, 1e6, what)))
      : new T.BufferAttribute(array, a.size, !!a.normalized);
  };
  const finite = (array: ArrayLike<number>, what: string) => {
    for (let i = 0; i < array.length; i++) if (!Number.isFinite(array[i])) refuse(what);
  };
  const geometries = list(wired.geometries, 8000, 'shape').map((g) => {
    const geometry = new T.BufferGeometry();
    for (const [name, a] of Object.entries(g.attributes)) {
      if (!word.test(name)) refuse('shape');
      geometry.setAttribute(name, attribute(a, 'shape'));
    }
    const at = geometry.getAttribute('position') as T.BufferAttribute | undefined;
    if (!at || at.itemSize !== 3) return refuse('shape');
    finite(at.array, 'shape');
    for (const a of Object.values(geometry.attributes))
      if (!(a instanceof T.InstancedBufferAttribute) && a.count < at.count) refuse('shape');
    if (g.index) {
      const index = g.index as Numbers;
      if (!(index instanceof Uint32Array || index instanceof Uint16Array)) return refuse('shape');
      budget.spend('bytes', index.byteLength);
      for (let i = 0; i < index.length; i++) if (index[i] >= at.count) refuse('shape');
      geometry.setIndex(new T.BufferAttribute(index, 1));
    }
    for (const part of list(g.groups, 64, 'shape'))
      geometry.addGroup(count(part.start, 1e9, 'shape'), count(part.count, 1e9, 'shape'), count(part.materialIndex, 63, 'shape'));
    return geometry;
  });

  const textures = list(wired.textures, 400, 'texture').map((t) => {
    const width = count(t.width, 4096, 'texture'),
      height = count(t.height, 4096, 'texture'),
      settings = t.settings;
    const format = t.painted ? T.RGBAFormat : (settings.format as T.PixelFormat),
      type = t.painted ? T.UnsignedByteType : (settings.type as T.TextureDataType);
    if (!formats.has(format) || !types.has(type) || !ArrayBuffer.isView(t.data)) return refuse('texture');
    if (t.data.length < width * height * channels[format]) return refuse('texture');
    budget.spend('bytes', t.data.byteLength * 1.34);
    const texture = new T.DataTexture(t.data as unknown as Uint8Array<ArrayBuffer>, width, height, format, type);
    for (const key of ['wrapS', 'wrapT', 'magFilter', 'minFilter', 'unpackAlignment'] as const)
      Object.assign(texture, { [key]: real(settings[key], 'texture') });
    texture.anisotropy = Math.min(16, Math.max(1, real(settings.anisotropy, 'texture')));
    texture.colorSpace = settings.colorSpace === T.SRGBColorSpace ? T.SRGBColorSpace : T.NoColorSpace;
    // Pixels arrive in the order of a picture: the first row is at the top.
    texture.flipY = !!settings.flipY;
    texture.premultiplyAlpha = !!settings.premultiplyAlpha;
    texture.generateMipmaps = !!settings.generateMipmaps;
    texture.repeat.fromArray(reals(t.repeat, 2, 'texture'));
    texture.offset.fromArray(reals(t.offset, 2, 'texture'));
    texture.needsUpdate = true;
    return texture;
  });

  // A list can name the same part many times, so count what comes out.
  let values = 0;
  const uniform = (v: WireValue, depth = 0): unknown => {
    if (depth > 2 || ++values > 50_000) return refuse('shader');
    if ('list' in v) return list(v.list, 256, 'shader').map((part) => uniform(part, depth + 1));
    if ('texture' in v) return textures[count(v.texture, textures.length - 1, 'shader')];
    if ('color' in v) return new T.Color().fromArray(reals(v.color, 3, 'shader'));
    if ('vector' in v) {
      const n = v.vector.length;
      const kind = n === 2 ? new T.Vector2() : n === 3 ? new T.Vector3() : new T.Vector4();
      return kind.fromArray(reals(v.vector, n === 2 || n === 3 ? n : 4, 'shader'));
    }
    if ('matrix' in v) return v.matrix.length === 9 ? new T.Matrix3().fromArray(v.matrix) : new T.Matrix4().fromArray(reals(v.matrix, 16, 'shader'));
    if ('number' in v) return typeof v.number === 'boolean' ? v.number : real(v.number, 'shader');
    return refuse('shader');
  };
  const materials = list(wired.materials, 1500, 'material').map((o: WireMaterial) => {
    if (o.shared !== undefined) {
      if (!Object.hasOwn(finishes, o.shared)) return refuse('material');
      return finishes[o.shared as keyof typeof finishes] as T.Material;
    }
    if (!Object.hasOwn(kinds, o.type)) return refuse('material');
    const m = new kinds[o.type as keyof typeof kinds]() as T.MeshStandardMaterial;
    for (const [key, v] of Object.entries(o.settings)) {
      if (!settings.includes(key) || !(key in m) || (typeof v !== 'boolean' && !Number.isFinite(v))) continue;
      if (typeof m[key as 'side'] !== typeof v && m[key as 'side'] !== null) continue;
      Object.assign(m, { [key]: v });
    }
    if (o.color) m.color.fromArray(reals(o.color, 3, 'material'));
    if (o.emissive) m.emissive?.fromArray(reals(o.emissive, 3, 'material'));
    if (o.normalScale) m.normalScale?.fromArray(reals(o.normalScale, 2, 'material'));
    for (const [key, i] of Object.entries(o.maps))
      if (maps.includes(key) && key in m) Object.assign(m, { [key]: textures[count(i, textures.length - 1, 'material')] });
    if (o.defines) {
      const defines: Record<string, unknown> = ((m as { defines?: Record<string, unknown> }).defines ??= {});
      for (const [key, v] of Object.entries(o.defines))
        if (word.test(key) && /^[\w. +-]{0,40}$/.test(String(v))) defines[key] = v;
    }
    if (o.season) m.userData.season = seasonKinds.includes(o.season) ? o.season : refuse('material');
    if (o.night) {
      const [day, evening] = reals(o.night, 2, 'material').map((n) => Math.min(20, Math.max(0, n)));
      out.lit.push({ material: m, day, evening });
    }
    if (o.shader) {
      const { vertex, fragment, uniforms } = o.shader;
      if (typeof vertex !== 'string' || typeof fragment !== 'string' || vertex.length + fragment.length > 300_000) return refuse('shader');
      // three.js writes these loops out as text before the graphics card sees them.
      for (const [, most] of (vertex + fragment).matchAll(/unroll_loop_start[^{]*<\s*(\d+)/g)) if (+most > 64) return refuse('shader');
      const inputs: Record<string, T.IUniform> = {};
      for (const [name, v] of Object.entries(uniforms)) {
        if (!word.test(name)) return refuse('shader');
        if ('live' in v && !lives.includes(v.live)) return refuse('shader');
        inputs[name] = 'live' in v ? live[v.live] : { value: uniform(v) };
      }
      // How deep the snow lies on the land (see soil() in the kit)
      const deep = inputs.soilSnow?.value;
      if (typeof deep === 'number') m.userData.snow = deep;
      const leaf = inputs.leafKind?.value;
      if (typeof leaf === 'number') m.userData.leaf = leaf;
      const text = vertex + '\u0000' + fragment;
      if (!programs.has(text)) programs.set(text, ++serial);
      const key = 'made-' + programs.get(text);
      m.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, inputs);
        shader.vertexShader = vertex;
        shader.fragmentShader = fragment;
      };
      m.customProgramCacheKey = () => key;
    }
    return m;
  });
  const material = (i: number) => materials[count(i, materials.length - 1, 'material')];

  for (const o of list(wired.meshes, 6000, 'mesh')) {
    const geometry = geometries[count(o.geometry, geometries.length - 1, 'mesh')],
      skin = Array.isArray(o.material) ? list(o.material, 64, 'mesh').map(material) : material(o.material);
    budget.spend('meshes', 1);
    let mesh: T.Mesh;
    if (o.copies) {
      const many = count(o.copies.count, 1e6, 'mesh');
      budget.spend('copies', many);
      const matrices = attribute(o.copies.matrices, 'mesh');
      if (matrices.itemSize !== 16 || matrices.count < many) refuse('mesh');
      finite(matrices.array, 'mesh');
      const copies = new T.InstancedMesh(geometry, skin, 0);
      copies.instanceMatrix = new T.InstancedBufferAttribute(matrices.array, 16);
      copies.count = many;
      if (o.copies.colors) {
        const colors = attribute(o.copies.colors, 'mesh');
        if (colors.itemSize !== 3 || colors.count < many) refuse('mesh');
        copies.instanceColor = new T.InstancedBufferAttribute(colors.array, 3);
      }
      copies.computeBoundingSphere();
      if (o.plants) out.plants.push(copies);
      if (o.fade) out.fading.push({ mesh: copies, from: Math.min(400, Math.max(5, real(o.fade, 'mesh'))) });
      mesh = copies;
    } else mesh = new T.Mesh(geometry, skin);
    if (o.moving) {
      const { does, ...sizes } = o.moving;
      if (!moves.includes(does)) refuse('mesh');
      const { x, y, radius, crank, phase, length, rise } = sizes;
      reals([x, y, radius, crank, phase, length, rise], 7, 'mesh');
      mesh.userData.moving = { does, x, y, radius: Math.max(0.05, Math.abs(radius)), crank, phase, length, rise } satisfies Moving;
    }
    if (o.truck !== undefined) {
      if (o.truck !== 1 && o.truck !== -1) refuse('mesh');
      mesh.userData.carrier = o.truck;
    }
    if (o.rig !== undefined) {
      const parts = rigs[count(o.rig, rigs.length - 1, 'motion')],
        mover = geometry.getAttribute('mover') as T.BufferAttribute | undefined;
      if (!mover || mover.itemSize !== 4) return refuse('motion');
      finite(mover.array, 'motion');
      for (let i = 0; i < mover.count; i++) if (!(mover.getX(i) >= -1 && mover.getX(i) < parts.length)) refuse('motion');
      geometry.userData.motions = parts;
      if (o.herd !== undefined) {
        const herd = count(o.herd, 6000, 'motion');
        if (!herds.has(herd)) herds.set(herd, {});
        mesh.userData.herd = herds.get(herd);
      }
    }
    // Thousands of leaves would make a double-click slow.
    if (o.plants) mesh.raycast = () => {};
    if (o.depth !== undefined) mesh.customDepthMaterial = material(o.depth);
    mesh.name = String(o.name).slice(0, 80);
    mesh.matrix.fromArray(reals(o.matrix, 16, 'mesh'));
    mesh.matrix.decompose(mesh.position, mesh.quaternion, mesh.scale);
    mesh.matrixAutoUpdate = !!o.moving;
    mesh.castShadow = !!o.casts;
    mesh.receiveShadow = !!o.receives;
    mesh.renderOrder = Math.min(50, Math.max(-50, real(o.order, 'mesh')));
    out.root.add(mesh);
  }
  return out;
}

// Turn the box's plain data into meshes. The box ran code from outside, so nothing in this
// data is trusted: unknown kinds are refused, and sizes and numbers are checked.
import * as T from 'three';
import { finishes } from '../box/finishes.ts';
import { maps, moves, settings, type Moving, type Numbers, type Wired, type WireAttribute, type WireMaterial, type WireValue } from '../box/wire.ts';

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
}
export class Budget {
  bytes = 900e6;
  meshes = 6000;
  copies = 1_200_000;
  spend(kind: 'bytes' | 'meshes' | 'copies', amount: number) {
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

let serial = 0;
const programs = new Map<string, number>();
export function unpack(wired: Wired, live: { time: T.IUniform; night: T.IUniform }, budget: Budget): Unpacked {
  const out: Unpacked = { root: new T.Group(), lit: [], plants: [], fading: [] };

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
        inputs[name] = 'live' in v ? live[v.live === 'night' ? 'night' : 'time'] : { value: uniform(v) };
      }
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

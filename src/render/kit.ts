import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import { PI } from '../math.ts';
import { tagged } from './season-kinds.ts';
import { motion, type Motion, type MotionWish } from '../motion/motions.ts';
export { PI, TAU, clamp, random, smooth } from '../math.ts';

export function texture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!);
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function finish(roughness: number, metalness = 0) {
  return new T.MeshStandardMaterial({ roughness, metalness, vertexColors: true });
}
export const matte = finish(0.92),
  satin = finish(0.349, 0.21),
  enamel = finish(0.211, 0.23),
  metal = finish(0.237, 0.815),
  blackIron = finish(0.374, 0.62),
  // Snow on a roof, which goes when the owner takes the snow off the table
  snowCap = tagged(finish(0.92), 'melts'),
  petals = tagged(finish(0.92), 'flowers');
export const warm = new T.MeshStandardMaterial({
  color: 0xffe6aa,
  emissive: 0xffb54d,
  emissiveIntensity: 2,
});
export type V = [number, number, number];
export type Color = T.ColorRepresentation;
export type Axis = 'x' | 'y' | 'z';
export type Rot = V | T.Quaternion;

const box = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 12, 8),
  ico = new T.IcosahedronGeometry(1, 0);
const tubes = new Map<number, T.CylinderGeometry>();
const rings = new Map<string, T.TorusGeometry>();
const quad = new T.PlaneGeometry();
const up = new T.Vector3(0, 1, 0);
const axis = {
  x: new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -PI / 2),
  z: new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), PI / 2),
  y: new T.Quaternion(),
};
const m = new T.Matrix4(),
  n = new T.Matrix3(),
  rot = new T.Quaternion(),
  euler = new T.Euler(),
  p = new T.Vector3(),
  sc = new T.Vector3(),
  tint = new T.Color();
const pos = new T.Vector3(),
  normal = new T.Vector3();

export class Surface {
  points: number[] = [];
  normals: number[] = [];
  tints: number[] = [];
  uv: number[] = [];
  indexes: number[] = [];
  // The motion that a corner belongs to, and for cloth the way to it from the pole
  movers: number[] = [];
  // Take in parts that rest. They belong to no motion.
  append(still: Surface) {
    const base = this.points.length / 3;
    for (const key of ['points', 'normals', 'tints', 'uv'] as const) for (const v of still[key]) this[key].push(v);
    for (const i of still.indexes) this.indexes.push(base + i);
    for (let i = 0; i < still.points.length; i += 3) this.movers.push(-1, 0, 0, 0);
  }
  data() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.points, 3));
    g.setIndex(this.indexes);
    if (this.uv.length) g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    if (this.normals.length) g.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3));
    else g.computeVertexNormals();
    if (this.tints.length) g.setAttribute('color', new T.Float32BufferAttribute(this.tints, 3));
    if (this.movers.length) g.setAttribute('mover', new T.Float32BufferAttribute(this.movers, 4));
    return g;
  }
}

// Flatten static pieces into one indexed geometry per finish, keeping the moving parts separate.
export class Batch {
  private bins = new Map<string, { skin: T.Material; moves: 'no' | 'near' | 'far'; surface: Surface }>();
  private rounded = new Map<string, RoundedBoxGeometry>();
  protected frame?: T.Matrix4;
  // How the parts of this batch move. Batches of one scene can share the list.
  motions: Motion[] = [];
  // In a model, parts that rest are drawn in one go with those that move.
  joins = false;
  // The height of the ground, for paths that don't give one
  ground?: (x: number, z: number) => number;
  private mover = -1;
  private along = new T.Vector3();
  private pinned = false;

  // Author a detail front-on, then place it with a yaw or full rotation.
  // It stays in the same static mesh as the rest of the model.
  stamp(at: V, turn: number | V, size: V, draw: () => void) {
    const saved = this.frame;
    this.frame = new T.Matrix4();
    if (typeof turn === 'number')
      this.frame
        .makeRotationY(turn)
        .scale(sc.set(...size))
        .setPosition(...at);
    else this.frame.compose(p.set(...at), rot.setFromEuler(euler.set(...turn)), sc.set(...size));
    if (saved) this.frame.premultiply(saved);
    try {
      draw();
    } finally {
      this.frame = saved;
    }
  }
  // Everything drawn inside moves as one part. Moves can be inside each other: a hand on an
  // arm on a figure that walks. What travels is drawn around 0, 0, 0 and faces +z.
  move(wish: MotionWish, draw: () => void) {
    const { frame, mover, along, pinned } = this;
    const own: MotionWish = { ...wish };
    const travels = wish.does === 'travel';
    if (frame) {
      // The author gives points and directions in the frame of the stamp.
      const turn = new T.Matrix3().setFromMatrix4(frame);
      const point = (v?: readonly number[]) => (v?.length === 3 ? new T.Vector3(...(v as V)).applyMatrix4(frame).toArray() : v);
      const way = (v?: readonly number[]) => (v?.length === 3 ? new T.Vector3(...(v as V)).applyMatrix3(turn).toArray() : v);
      own.at = point(wish.at ?? [0, 0, 0]);
      if (wish.by || wish.does === 'bob') own.by = way(wish.by ?? [0, 0.06, 0]);
      if (wish.does === 'wave') own.along = way(wish.along ?? [1, 0, 0]);
      const about = wish.axis ?? (wish.joint === 'steer' ? 'y' : wish.does === 'turn' || wish.does === 'sway' || wish.does === 'wave' ? 'z' : 'x');
      own.axis = way(typeof about === 'string' ? { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }[about] : about);
      if (wish.spot?.length === 2) {
        const [x, , z] = point([wish.spot[0], 0, wish.spot[1]])!;
        own.spot = [x, z];
      }
      if (Array.isArray(wish.path) && wish.path[0]?.length === 3) own.path = wish.path.map((v) => point(v)!);
    }
    const next = motion(own, mover, this.ground);
    this.mover = this.motions.push(next) - 1;
    if (wish.does === 'wave') {
      const [x, y, z] = own.along ?? [1, 0, 0];
      this.along = new T.Vector3(x, y, z).normalize();
    }
    if (travels) this.frame = undefined;
    // The shadow of the scenery is drawn once, so things that leave their place have none in it.
    const big = travels || wish.does === 'blink' || (wish.does === 'pose' && (Math.abs(next.angle) > 0.5 || Math.hypot(...next.by) > 0.5));
    this.pinned = pinned || !(wish.shadow ?? !big);
    const from = this.count();
    try {
      draw();
      if (travels && wish.shadow !== false) this.contact(from);
    } finally {
      Object.assign(this, { frame, mover, along, pinned });
    }
  }
  private count() {
    return new Map([...this.bins].map(([key, { surface }]) => [key, surface.points.length]));
  }
  // A soft shadow under something that goes over the ground
  private contact(from: Map<string, number>) {
    let [w, e, n, s, low] = [Infinity, -Infinity, Infinity, -Infinity, Infinity];
    const each = (visit: (x: number, y: number, z: number) => void) => {
      for (const [key, { surface }] of this.bins)
        for (let i = from.get(key) ?? 0; i < surface.points.length; i += 3) visit(surface.points[i], surface.points[i + 1], surface.points[i + 2]);
    };
    each((_, y) => (low = Math.min(low, y)));
    if (Math.abs(low) > 0.3) return;
    each((x, y, z) => {
      if (y > low + 0.9) return;
      [w, e, n, s] = [Math.min(w, x), Math.max(e, x), Math.min(n, z), Math.max(s, z)];
    });
    this.plane(0x000000, [(w + e) / 2, low + 0.03, (n + s) / 2], (e - w) * 1.25 + 0.35, (s - n) * 1.25 + 0.35, shadow, [-PI / 2, 0, 0]);
  }
  add(
    g: T.BufferGeometry,
    color: Color,
    at: V,
    size: V = [1, 1, 1],
    skin: T.Material = matte,
    turn?: Rot,
  ) {
    const moves = this.mover < 0 ? 'no' : this.pinned ? 'far' : 'near',
      key = skin.uuid + moves;
    let bin = this.bins.get(key);
    if (!bin) this.bins.set(key, (bin = { skin, moves, surface: new Surface() }));
    const b = bin.surface,
      cloth = this.mover >= 0 && this.motions[this.mover].does === 'wave' ? this.motions[this.mover] : undefined;
    const base = b.points.length / 3,
      a = g.attributes;
    if (!turn) rot.identity();
    else if (Array.isArray(turn)) rot.setFromEuler(euler.set(...turn));
    else rot.copy(turn);
    m.compose(p.set(...at), rot, sc.set(...size));
    if (this.frame) m.premultiply(this.frame);
    n.getNormalMatrix(m);
    tint.set(color);
    for (let i = 0; i < a.position.count; i++) {
      pos.fromBufferAttribute(a.position, i).applyMatrix4(m);
      normal.fromBufferAttribute(a.normal, i).applyNormalMatrix(n);
      b.points.push(pos.x, pos.y, pos.z);
      b.normals.push(normal.x, normal.y, normal.z);
      // A shape can bring a color for each corner, such as a loft with stripes.
      if (a.color) b.tints.push(tint.r * a.color.getX(i), tint.g * a.color.getY(i), tint.b * a.color.getZ(i));
      else b.tints.push(tint.r, tint.g, tint.b);
      if (a.uv) b.uv.push(a.uv.getX(i), a.uv.getY(i));
      else b.uv.push(0, 0);
      if (cloth) {
        const { at, ripple } = cloth,
          { x, y, z } = this.along;
        const off = ripple * Math.max(0, (pos.x - at[0]) * x + (pos.y - at[1]) * y + (pos.z - at[2]) * z);
        b.movers.push(this.mover, x * off, y * off, z * off);
      } else if (this.mover >= 0) b.movers.push(this.mover, 0, 0, 0);
    }
    if (g.index) {
      for (let i = 0; i < g.index.count; i++) b.indexes.push(base + g.index.getX(i));
    } else for (let i = 0; i < a.position.count; i++) b.indexes.push(base + i);
  }
  box(c: Color, at: V, size: V, skin?: T.Material, turn?: Rot) {
    this.add(box, c, at, size, skin, turn);
  }
  round(c: Color, at: V, size: V, r: number, skin?: T.Material, turn?: Rot) {
    // Platform stones, windows and luggage repeat the same bevels. Copy
    // from one template per size and release it with the batch.
    const key = size.join('/') + '/' + r;
    let g = this.rounded.get(key);
    if (!g) {
      g = new RoundedBoxGeometry(...size, 1, r);
      this.rounded.set(key, g);
    }
    this.add(g, c, at, [1, 1, 1], skin, turn);
  }
  ball(c: Color, at: V, size: V, skin?: T.Material, turn?: Rot) {
    this.add(sphere, c, at, size, skin, turn);
  }
  stone(c: Color, at: V, size: V, skin?: T.Material, turn?: Rot) {
    this.add(ico, c, at, size, skin, turn);
  }
  cyl(c: Color, at: V, r: number, h: number, dir: Axis = 'y', skin?: T.Material, sides = 16, rt = r) {
    let g = tubes.get(sides);
    if (rt !== r) g = new T.CylinderGeometry(rt / r, 1, 1, sides);
    else if (!g) {
      g = new T.CylinderGeometry(1, 1, 1, sides);
      tubes.set(sides, g);
    }
    this.add(g, c, at, [r, h, r], skin, axis[dir]);
  }
  rod(c: Color, a: V, b: V, r: number, skin?: T.Material, sides = 8) {
    const v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      len = v.length();
    if (len < 0.00001) return;
    const q = new T.Quaternion().setFromUnitVectors(up, v.normalize());
    let g = tubes.get(sides);
    if (!g) {
      g = new T.CylinderGeometry(1, 1, 1, sides);
      tubes.set(sides, g);
    }
    this.add(g, c, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [r, len, r], skin, q);
  }
  pipe(c: Color, path: V[], r: number, skin?: T.Material) {
    this.add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(path.map((v) => new T.Vector3(...v))),
        path.length * 4,
        r,
        7,
        false,
      ),
      c,
      [0, 0, 0],
      [1, 1, 1],
      skin,
    );
  }
  ring(c: Color, at: V, r: number, width: number, dir: Axis = 'z', skin?: T.Material, sides = 32) {
    const key = [r, width, sides].join('/');
    let g = rings.get(key);
    if (!g) {
      g = new T.TorusGeometry(r, width, 6, sides);
      rings.set(key, g);
    }
    this.add(
      g,
      c,
      at,
      [1, 1, 1],
      skin,
      dir === 'x' ? [0, PI / 2, 0] : dir === 'y' ? [PI / 2, 0, 0] : undefined,
    );
  }
  plane(c: Color, at: V, w: number, h: number, skin: T.Material, turn?: Rot) {
    this.add(quad, c, at, [w, h, 1], skin, turn);
  }
  build(parent: T.Object3D, name: string, cast = true, receive = true) {
    const group = new T.Group();
    group.name = name;
    if (this.joins)
      for (const [key, { skin, surface }] of this.bins) {
        const near = this.bins.get(skin.uuid + 'near');
        if (!key.endsWith('no') || !near) continue;
        near.surface.append(surface);
        this.bins.delete(key);
      }
    for (const { skin, moves, surface } of this.bins.values()) {
      const o = new T.Mesh(surface.data(), skin);
      o.castShadow = cast && !skin.transparent && moves !== 'far';
      o.receiveShadow = receive;
      if (moves !== 'no') o.geometry.userData.motions = this.motions;
      group.add(o);
    }
    this.bins.clear();
    parent.add(group);
    return group;
  }
}

const texts = new Map<string, T.Material>();
// Printed signs and transfers are painted at startup. No external fonts/images.
// The place on station signs and destination boards. A made layout sets its own.
export const signs = { station: 'FALKENRIED' };
export function lettering(
  text: string,
  ink = '#fff2ca',
  bg = '',
  weight = 'bold',
  serif = false,
  cache = true,
) {
  const key = [text, ink, bg, weight, serif].join('|');
  let material = cache ? texts.get(key) : undefined;
  if (!material) {
    const tex = texture(512, 128, (c) => {
      if (bg) {
        c.fillStyle = bg;
        c.fillRect(0, 0, 512, 128);
        c.lineWidth = 4;
        c.strokeStyle = ink;
        c.strokeRect(7, 7, 498, 114);
      }
      c.fillStyle = ink;
      c.font = weight + ' 94px ' + (serif ? 'Georgia,serif' : 'Arial,sans-serif');
      c.textBaseline = 'middle';
      c.textAlign = 'center';
      c.fillText(text, 256, 69, 470);
    });
    material = new T.MeshStandardMaterial({
      map: tex,
      roughness: 0.65,
      // Keep fractional coverage on tiny printed transfers. A binary
      // alpha cutoff breaks up the letters as they cross pixel centres.
      transparent: !bg,
      depthWrite: !!bg,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    if (cache) texts.set(key, material);
  }
  return material;
}

// Only these decals can be renumbered. Fixed weights and destination boards stay intact.
export function numberPlate(text: string, ink: string, bg = '') {
  const plate = lettering(text, ink, bg);
  plate.userData.numberPlate = { text, ink, bg };
  return plate;
}

export function radialShade() {
  const tex = texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(24,16,8,.95)');
    g.addColorStop(0.48, 'rgba(24,16,8,.62)');
    g.addColorStop(1, 'rgba(24,16,8,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  return new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, vertexColors: true });
}
export const shadow = radialShade();

export function halo(scene: T.Object3D, at: V, size: number) {
  const sprite = new T.Sprite(glow);
  sprite.position.set(...at);
  sprite.scale.setScalar(size);
  scene.add(sprite);
  return sprite;
}
export const glow = new T.SpriteMaterial({
  map: texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [i, t] of [1, 0.44, 0.17, 0.082, 0.041, 0.018, 0.006, 0].entries())
      g.addColorStop(i / 7, 'rgba(255,176,77,' + t + ')');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  }),
  // Add the lamp halo to RGB without changing the steam transmittance.
  blending: T.CustomBlending,
  blendSrc: T.SrcAlphaFactor,
  blendDst: T.OneFactor,
  blendSrcAlpha: T.ZeroFactor,
  blendDstAlpha: T.OneFactor,
  transparent: true,
  depthWrite: false,
  opacity: 0.65,
});

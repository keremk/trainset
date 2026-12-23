import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import { PI } from '../math.ts';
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
  blackIron = finish(0.374, 0.62);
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
  data() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.points, 3));
    g.setIndex(this.indexes);
    if (this.uv.length) g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    if (this.normals.length) g.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3));
    else g.computeVertexNormals();
    if (this.tints.length) g.setAttribute('color', new T.Float32BufferAttribute(this.tints, 3));
    return g;
  }
}

// Flatten static pieces into one indexed geometry per finish, keeping the moving parts separate.
export class Batch {
  private bins = new Map<T.Material, Surface>();
  private rounded = new Map<string, RoundedBoxGeometry>();
  private frame?: T.Matrix4;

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
  add(
    g: T.BufferGeometry,
    color: Color,
    at: V,
    size: V = [1, 1, 1],
    skin: T.Material = matte,
    turn?: Rot,
  ) {
    let b = this.bins.get(skin);
    if (!b) {
      b = new Surface();
      this.bins.set(skin, b);
    }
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
    for (const [mat, s] of this.bins) {
      const o = new T.Mesh(s.data(), mat);
      o.castShadow = cast && !mat.transparent;
      o.receiveShadow = receive;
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

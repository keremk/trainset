import * as T from 'three';
import { Batch, Surface, PI, TAU, clamp, random, shadow, texture, type V } from '../render/kit.ts';
import { bank, height, path, roomForTree, noise, flatSite, fertility } from './fields.ts';
import { distanceToTrack } from '../railway/line.ts';
import { cottages } from './buildings.ts';

type Rng = () => number;
const choice = <T>(a: T[], r: Rng) => a[Math.floor(r() * a.length)];

function needles() {
  return texture(384, 384, (c) => {
    const rn = random(659);
    const line = (x: number, y: number, u: number, v: number, t: number, w: number) => {
      c.strokeStyle = 'rgb(' + t + ',' + t + ',' + Math.floor(t * 0.89) + ')';
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(u, v);
      c.stroke();
    };
    c.lineCap = 'round';
    line(192, 383, 192, 11, 101, 6);
    for (let i = 0; i < 50; i++) {
      const sign = i % 2 === 0 ? 1 : -1,
        y = 369 - i * 6.92;
      const len = (77 + rn() * 108) * Math.pow(y / 385, 0.55);
      const bend = (0.21 + rn() * 0.66) * len;
      line(192, y, 192 + sign * len, y - bend, 119, 4);
      for (let j = 0; j < 20; j++) {
        const f = j / 20,
          xx = 192 + sign * len * f,
          yy = y - f * bend;
        const w = Math.min(yy * 0.64, (7 + rn() * 52) * (1 - f * 0.52));
        const dx = sign * w * (rn() - 0.21),
          dy = -w * (rn() * 0.65 + 0.55);
        const t = Math.floor(143 + rn() * 65 + f * 35);
        line(xx, yy, xx + dx, yy + dy, t, 3.8);
        for (let l = 0; l < 11; l++) {
          const a = xx + (dx * l) / 11,
            b = yy + (dy * l) / 11;
          line(a, b, a + (rn() - 0.5) * 24, b - 4 - rn() * 10, t + Math.floor(rn() * 57 - 25), 1.6);
        }
      }
    }
  });
}

function leaves() {
  return texture(384, 384, (c) => {
    const rn = random(6742);
    for (let i = 0; i < 76; i++) {
      const angle = TAU * rn(),
        r = 131 * Math.sqrt(rn());
      const x = 192 + Math.sin(angle) * r,
        y = 191 + Math.cos(angle) * r;
      const bright = 179 + rn() * 67;
      for (let j = 0; j < 71; j++) {
        const a = TAU * rn(),
          size = rn() * 52;
        const t = bright + rn() * 61 - 46;
        c.fillStyle = 'rgb(' + t + ',' + t + ',' + t * 0.93 + ')';
        c.beginPath();
        c.ellipse(
          x + size * Math.cos(a),
          y + size * Math.sin(a),
          2.3 + rn() * 5,
          3 + rn() * 6,
          rn() * PI,
          0,
          TAU,
        );
        c.fill();
      }
    }
  });
}

function grassTexture(flowers = false) {
  return texture(256, 128, (c) => {
    const rn = random(843);
    for (let i = 0; i < 233; i++) {
      const x = rn() * 242 + 7,
        h = (0.081 + rn() * 0.841) * (1 - Math.pow(Math.abs(x - 128) / 128, 2) * 0.82) * 122,
        y = 130 - h;
      const dx = (rn() - 0.5) * h * 1.193 + (x - 127) * 0.164;
      const tone = 164 + rn() * 97;
      c.beginPath();
      c.moveTo(x - 1.6, 129);
      c.quadraticCurveTo(x, y + h * 0.33, x + dx, y);
      c.quadraticCurveTo(x + 2, y + h * 0.37, x + 1.6, 129);
      c.fillStyle = 'rgb(' + tone + ',' + tone + ',' + tone * 0.85 + ')';
      c.fill();
      if (flowers && i % 7 === 0) {
        c.fillStyle = rn() > 0.58 ? '#f8ab28' : '#fff7da';
        c.beginPath();
        c.arc(x + dx, y, 2 + rn() * 2, 0, TAU);
        c.fill();
      }
    }
    const a = c.createLinearGradient(0, 0, 0, 128);
    a.addColorStop(0, 'rgba(39,44,12,0)');
    a.addColorStop(0.64, 'rgba(39,44,12,.14)');
    a.addColorStop(1, 'rgba(29,35,11,.41)');
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = a;
    c.fillRect(0, 0, 256, 128);
  });
}

function leafSurface(tex: T.Texture, test = 0.38) {
  tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping;
  tex.anisotropy = 2;
  const mat = new T.MeshLambertMaterial({
    map: tex,
    alphaTest: test,
    vertexColors: true,
    side: T.DoubleSide,
  });
  // Both sides use the outward canopy normal, so reverse-facing leaves don't turn black.
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;',
    );
  };
  return mat;
}

const v0 = new T.Vector3(),
  v1 = new T.Vector3(),
  v2 = new T.Vector3();
function card(b: Surface, center: V, right: V, up: V, normal: V, brightness: number, root: number) {
  const k = b.points.length / 3;
  v0.set(...center);
  v1.set(...right);
  v2.set(...up);
  for (let i = 0; i < 4; i++) {
    const r = (i % 2) - 0.5,
      u = Math.floor(i / 2) - 0.5;
    b.points.push(v0.x + v1.x * r + v2.x * u, v0.y + v1.y * r + v2.y * u, v0.z + v1.z * r + v2.z * u);
    b.normals.push(...normal);
    b.uv.push(r + 0.5, u + 0.5);
    const g = i < 2 ? brightness * root : brightness;
    b.tints.push(g, g, g);
  }
  b.indexes.push(k, k + 1, k + 3, k, k + 3, k + 2);
}

// Each tree mesh is expressed in multiples of its total height. Twigs are textured in 3D layers.
function conifer(seed: number) {
  const b = new Surface(),
    rn = random(seed);
  const girth = 0.162 + rn() * 0.06;
  for (let i = 0; i < 15; i++) {
    const f = i / 15,
      y = 0.261 + 0.645 * f;
    const count = Math.floor(10 - 4 * f),
      off = rn() * TAU;
    for (let j = 0; j < count; j++) {
      const a = off + (TAU * (j + rn() * 0.4)) / count,
        dx = Math.sin(a),
        dz = Math.cos(a);
      const l = girth * (0.786 + rn() * 0.328) * (1.08 - f) * (0.91 + 0.15 * Math.sin(5 * f));
      const fall = l * (0.37 + rn() * 0.482 - f * 0.61);
      const w = l * (0.74 + rn() * 0.55);
      const center: V = [dx * l * 0.471, y + rn() * 0.052 - fall * 0.44, dz * l * 0.471];
      const norm: V = [dx * 0.72, 0.68, dz * 0.72];
      const light = (0.818 + rn() * 0.661) * (0.78 + 0.594 * f);
      card(
        b,
        center,
        [w * dz, 0.029 * (rn() - 0.5), -w * dx],
        [l * dx, -fall, l * dz],
        norm,
        light,
        0.34,
      );
      card(
        b,
        center,
        [dz * w * 0.54, w * 0.55, -dx * w * 0.54],
        [l * dx, -fall, l * dz],
        norm,
        light * 0.82,
        0.24,
      );
    }
  }
  for (let i = 0; i < 6; i++)
    card(
      b,
      [0, 0.913, 0],
      [0.074 * Math.cos(i), 0, 0.074 * Math.sin(i)],
      [0, 0.163, 0],
      [0, 1, 0],
      1.19,
      0.47,
    );
  return b.data();
}

function broadleaf(seed: number) {
  const b = new Surface(),
    rn = random(seed);
  // A crown is a set of uneven bunches. Give the cards within each bunch
  // a common outward normal so their edges disappear when circling the tree.
  for (let i = 0; i < 22; i++) {
    const a = i * 2.39996,
      u = i / 22;
    const r = Math.sqrt(1 - (2 * u - 1) ** 2) * (0.172 + 0.101 * rn());
    const x = r * Math.sin(a),
      z = r * Math.cos(a);
    const y = 0.403 + 0.523 * u + rn() * 0.061;
    const lum = 0.711 + rn() * 0.634;
    const k = 0.845 + 0.292 * rn();
    for (let j = 0; j < 12; j++) {
      const angle = rn() * TAU,
        dx = Math.sin(angle),
        dz = Math.cos(angle);
      const w = (0.136 + rn() * 0.117) * k;
      const f = rn() * TAU,
        rad = rn() * 0.099;
      const ox = Math.cos(f) * rad,
        oz = Math.sin(f) * rad,
        oy = (rn() - 0.5) * 0.136;
      const norm: V = [x + ox * 0.75, 0.091 + u * 0.181 + oy, z + oz * 0.75];
      const yTilt = rn() * 1.39 - 0.56;
      card(
        b,
        [x + ox, y + oy, z + oz],
        [w * dz, w * yTilt, -w * dx],
        [w * (rn() * 1.19 - 0.5) * dx, w * (0.575 + rn() * 0.481), w * (rn() * 1.14 - 0.45) * dz],
        norm,
        lum * (0.732 + rn() * 0.53) * (u * 0.582 + 0.738),
        0.593,
      );
    }
  }
  return b.data();
}

type Instance = [number, number, number, number, number, number, number, T.Color];
function scatter(
  scene: T.Scene,
  g: T.BufferGeometry,
  mat: T.Material,
  items: Instance[],
  name: string,
  cast = false,
) {
  if (!items.length) return;
  // Cull distant parts of the forest and verge independently. A single
  // board-wide bounding sphere submitted even the groves behind the camera.
  const bins = new Map<number, Instance[]>();
  const span = name === 'Groves' ? 60 : 33;
  for (const item of items) {
    const key = Math.floor((item[0] + 82) / span) * 8 + Math.floor((item[2] + 46) / span);
    if (!bins.has(key)) bins.set(key, []);
    bins.get(key)!.push(item);
  }
  for (const list of bins.values()) {
    const o = new T.InstancedMesh(g, mat, list.length);
    o.renderOrder = 4;
    o.name = name;
    const obj = new T.Object3D();
    list.forEach(([x, y, z, sx, sy, sz, a, c], i) => {
      obj.position.set(x, y, z);
      obj.rotation.y = a;
      obj.scale.set(sx, sy, sz);
      obj.updateMatrix();
      o.setMatrixAt(i, obj.matrix);
      o.setColorAt(i, c);
    });
    o.castShadow = cast;
    o.receiveShadow = true;
    scene.add(o);
  }
}

function woodland(scene: T.Scene) {
  const fir = leafSurface(needles(), 0.34),
    oak = leafSurface(leaves(), 0.36);
  const rn = random(36979),
    b = new Batch();
  const buckets: Instance[][] = [[], [], [], [], []];
  const positions: V[] = [];
  const place = (x: number, z: number, h: number, type: number) => {
    const y = height(x, z);
    positions.push([x, h, z]);
    const con = type < 3,
      width = h * (1.04 + rn() * 0.343);
    const col = new T.Color(
      choice(
        con
          ? [0x526732, 0x43582b, 0x3c582a, 0x5b6d2e, 0x465b29, 0x354527]
          : [0xa96223, 0xcb892d, 0xb45224, 0xac6a26, 0x8e8d2b, 0x798036, 0xcb9b34],
        rn,
      ),
    ).multiplyScalar(0.78 + rn() * 0.54);
    buckets[type].push([x, y - 0.23, z, width, h, width, rn() * TAU, col]);
    b.cyl(0x513627, [x, y + h * 0.34 - 0.32, z], h * 0.017, h * 0.89, 'y', matteTrunk, 7, h * 0.005);
    if (!con)
      for (let i = 0; i < 8; i++) {
        const a = (TAU * i) / 8;
        b.rod(
          0x573a21,
          [x, y + h * (0.22 + i * 0.035), z],
          [x + h * 0.24 * Math.sin(a), y + h * (0.46 + i * 0.045), z + h * 0.24 * Math.cos(a)],
          h * 0.007,
          matteTrunk,
          5,
        );
      }
    b.plane(0x000000, [x, y + 0.065, z], width * 0.83, width * 0.83, shadow, [-PI / 2, 0, 0]);
  };
  const matteTrunk = new T.MeshLambertMaterial({ vertexColors: true });
  // Keep the outside of the front straight open for close tracking shots.
  for (const [x, z, h, t] of [
    [-4, 17, 11, 1],
    [-8, 21, 9, 2],
    [-12, 19, 10.7, 3],
    [16.4, 16, 8.5, 4],
    [22, 13, 9.3, 1],
    [25, 18, 8.6, 0],
    [-20, 22, 10, 1],
    [-22, 25, 7.3, 3],
    [-38, 26, 10, 1],
    [-41, 23, 12, 2],
    [34, 23, 9.1, 3],
    [36, 21, 8.9, 0],
  ])
    place(x, z, h, t);
  for (let i = 0; i < 1800; i++) {
    const x = (rn() - 0.5) * 155,
      z = (rn() - 0.5) * 86;
    if (
      Math.hypot(Math.max(0, Math.abs(x) - 39), z) > 33 ||
      !roomForTree(x, z) ||
      z > 28 ||
      distanceToTrack(x, z) < 4.8 ||
      z < -34 ||
      Math.abs(x) > 70
    )
      continue;
    if (cottages.some((c) => Math.hypot(x - c.x, z - c.z) < 7.8)) continue;
    const hill = height(x, z);
    if (hill < 1.38 && noise(x * 0.12, z * 0.12) < 0.68) continue;
    if (hill < -0.4 && bank(x, z) < 1.9) continue;
    if (positions.some(([u, h, v]) => Math.hypot(x - u, z - v) < Math.min(4.05, h * 0.3 + 0.763)))
      continue;
    const size = 5.1 + rn() ** 0.88 * 8.4;
    place(
      x,
      z,
      size,
      rn() > 0.17 + (hill < 1 ? 0.29 : 0) ? Math.floor(rn() * 3) : 3 + Math.floor(rn() * 2),
    );
  }
  buckets.forEach((list, k) =>
    scatter(
      scene,
      k < 3 ? conifer(3587 + k) : broadleaf(648 + k),
      k < 3 ? fir : oak,
      list,
      'Groves',
      true,
    ),
  );
  b.build(scene, 'Tree trunks and contact');
  const shrubs: Instance[] = [];
  for (let i = 0; i < 890; i++) {
    const x = rn() * 156 - 78,
      z = rn() * 89 - 44.5;
    if (
      !roomForTree(x, z) ||
      distanceToTrack(x, z) < 3.2 ||
      cottages.some((c) => Math.hypot(x - c.x, z - c.z) < 5.4)
    )
      continue;
    const s = rn() * 1.62 + 0.52;
    shrubs.push([
      x,
      height(x, z) - s * 0.35,
      z,
      s * 1.35,
      s,
      s * 1.35,
      rn() * TAU,
      new T.Color(choice([0x465c1f, 0x6a6b27, 0x697f2f, 0x75771b], rn)),
    ]);
  }
  const shrub = new Surface();
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4,
      x = Math.cos(a) * 0.227,
      z = Math.sin(a) * 0.227;
    card(
      shrub,
      [x * (1 - i * 0.034), 0.442 + i * 0.017, z * (1 - i * 0.034)],
      [z * 2.04, rn() * 0.27 - 0.13, -x * 2.041],
      [x * (rn() + 0.21), 0.355 + rn() * 0.126, z * (rn() + 0.21)],
      [x, 0.517, z],
      0.991 + rn() * 0.741,
      0.419,
    );
  }
  scatter(scene, shrub.data(), oak, shrubs, 'Understory', true);
}

function meadow(scene: T.Scene) {
  const blades = new Surface();
  for (let i = 0; i < 2; i++) {
    const a = (i * PI) / 2;
    card(
      blades,
      [0, 0.401, 0],
      [Math.cos(a), 0, Math.sin(a)],
      [0.141, 0.939, 0.136],
      [0, 1, 0],
      1.17,
      0.71,
    );
  }
  const geom = blades.data(),
    rn = random(3921),
    grass: Instance[] = [],
    flowers: Instance[] = [];
  for (let i = 0; i < 45000; i++) {
    const x = rn() * 159 - 79.5,
      z = i < 16400 ? 33.2 + rn() * 12.5 : rn() * 91.4 - 45.7;
    const d = distanceToTrack(x, z);
    if (
      d < 1.788 ||
      flatSite(x, z) ||
      path(x, z) < 1.3 ||
      bank(x, z) < -0.4 ||
      (z < -24 && z > -31 && x > -14 && x < 33)
    )
      continue;
    if (cottages.some((c) => Math.abs(x - c.x) < c.w * 0.52 && Math.abs(z - c.z) < c.d * 0.53)) continue;
    const y = height(x, z),
      g = fertility(x, z);
    const flower = rn() < 0.146 && g > 0.46;
    const size =
      (0.13 + rn() ** 2 * 0.49) *
      (d < 2.47 ? 0.62 : 1) *
      (y > 3 ? 0.8 : 1) *
      (0.82 + 0.41 * noise(x * 0.77, z * 0.77));
    const color = new T.Color(flower ? 0xc7c877 : 0xc2a75a).lerp(
      new T.Color(flower ? 0x94a245 : 0x65772f),
      clamp(g * 1.79 - 0.439),
    );
    color.multiplyScalar(0.698 + rn() * 0.937);
    (flower ? flowers : grass).push([
      x,
      y - 0.045,
      z,
      size * 1.55,
      size,
      size * 1.56,
      TAU * rn(),
      color,
    ]);
  }
  scatter(scene, geom, leafSurface(grassTexture(), 0.26), grass, 'Tufts');
  scatter(scene, geom, leafSurface(grassTexture(true), 0.27), flowers, 'Meadow flowers');
  // Clusters of small blooms pick out the length of the verge in a close tracking shot.
  const blooms = new Batch();
  for (let i = 0; i < 109; i++) {
    const x = rn() * 128 - 64,
      z = 35.1 + rn() ** 1.68 * 8.46;
    if (height(x, z) < -0.043 || distanceToTrack(x, z) < 2.091) continue;
    const tint = choice([0xe5b33b, 0xffdda1, 0xf4f3d9, 0xc05321, 0xe6a329], rn);
    for (let j = 0; j < 18; j++) {
      const u = x + (rn() - 0.5) * 1.341,
        v = z + (rn() - 0.5) * 0.821;
      const h = height(u, v) + rn() * 0.201 + 0.182;
      const size = 0.017 + rn() * 0.034;
      blooms.stone(tint, [u, h, v], [size, 0.022, size * 0.965], undefined, [rn(), rn(), rn()]);
      blooms.rod(0x747328, [u, h - 0.433, v - 0.052], [u, h - 0.019, v], 0.006, undefined, 3);
    }
  }
  blooms.build(scene, 'Trackside wildflowers', false);
}

export function foliage(scene: T.Scene) {
  woodland(scene);
  meadow(scene);
}

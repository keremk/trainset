// The small scenes of Falkenried that move: sheep beside the line, washing in a garden and a
// cyclist on the lane.
import * as T from 'three';
import type { Copy } from '../railway/layout.ts';
import type { Figure } from '../railway/figures.ts';
import { Batch, Surface, TAU, matte, random, satin, type V } from '../render/kit.ts';
import type { Life } from '../motion/life.ts';
import { travel } from '../motion/motions.ts';
import { road } from './fields.ts';
import { cyclist } from './figures.ts';
import type { Ground } from './habitat.ts';
import { contains, footprint, rectangle, type Plot } from './plots.ts';
import { loft } from './sculpt.ts';

const wool = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 });

// Drawn at the size of a grown animal, facing +z
function sheep(grazes: boolean) {
  const b = new Batch(),
    r = random(grazes ? 91 : 47),
    dark = 0x3b322c;
  b.joins = true;
  b.ball(0xe8e8e8, [0, 0.63, -0.03], [0.29, 0.275, 0.5], wool);
  // The curls of the fleece
  for (let i = 0; i < 150; i++) {
    const a = r() * TAU,
      c = 1 - r() * 1.7,
      q = Math.sqrt(1 - c * c),
      s = 0.05 + r() * 0.03;
    b.stone(new T.Color(0xffffff).multiplyScalar(0.7 + r() * 0.3), [Math.cos(a) * q * 0.275, 0.63 + c * 0.26, -0.03 + Math.sin(a) * q * 0.48], [s, s * 0.85, s], wool);
  }
  for (const x of [-0.13, 0.13])
    for (const z of [-0.33, 0.27]) {
      b.rod(dark, [x, 0.46, z], [x, 0.03, z + 0.02], 0.036, wool, 8);
      b.ball(0x1f1a17, [x, 0.03, z + 0.03], [0.045, 0.035, 0.06], wool);
    }
  b.move({ does: 'sway', at: [0, 0.74, -0.5], axis: 'z', angle: 0.35, seconds: 1.3 }, () =>
    b.ball(0xf4f1ea, [0, 0.62, -0.55], [0.06, 0.14, 0.055], wool),
  );
  const neck: V = [0, 0.7, 0.36],
    // Down in the grass, or up
    face: V = grazes ? [0, 0.27, 0.64] : [0, 0.92, 0.63];
  const head = () => {
    b.pipe(0xf6f3ec, [neck, [0, (neck[1] + face[1]) / 2 + 0.02, (neck[2] + face[2]) / 2 + 0.03], [0, face[1] + (grazes ? 0.08 : 0), face[2] - 0.04]], 0.13, wool);
    b.stamp(face, [grazes ? 0.95 : 0.35, 0, 0], [1, 1, 1], () => {
      b.ball(dark, [0, 0, 0.06], [0.098, 0.108, 0.19], wool);
      b.ball(dark, [0, -0.025, 0.2], [0.068, 0.068, 0.085], wool);
      b.ball(0xe9e6df, [0, 0.085, -0.03], [0.115, 0.075, 0.115], wool);
      for (const s of [-1, 1]) {
        b.ball(dark, [s * 0.135, 0.035, -0.035], [0.085, 0.026, 0.042], wool, [0, 0, s * -0.3]);
        b.ball(0x0c0a09, [s * 0.071, 0.03, 0.08], [0.016, 0.018, 0.018], satin);
      }
    });
  };
  if (grazes)
    b.move({ does: 'pose', at: neck, axis: 'x', angle: -1.05, seconds: 0.9, when: 'train', reach: 30, shadow: true }, () =>
      b.move({ does: 'sway', at: neck, axis: 'x', angle: 0.13, seconds: 2.1 }, head),
    );
  else b.move({ does: 'sway', at: neck, axis: 'y', angle: 0.55, seconds: 7 }, head);
  return b.build(new T.Group(), 'Sheep');
}

// Where the plants grow anyway: never on a slope, a root or another animal
function pasture(ground: Ground, count: number) {
  const r = random(613),
    spots: { x: number; z: number; yaw: number; size: number }[] = [];
  for (let i = 0; i < 900 && spots.length < count; i++) {
    const x = 9 + (r() - 0.5) * 44 * Math.sqrt(r()),
      z = 40.3 + (r() - 0.5) * 7.4,
      size = spots.length % 5 === 4 ? 0.56 + r() * 0.08 : 0.94 + r() * 0.14,
      { dx, dz } = ground.at(x, z);
    if (Math.hypot(dx, dz) > 0.3) continue;
    if (ground.roots.some((p) => Math.hypot(p.x - x, p.z - z) < 1.25)) continue;
    // A lamb keeps close to its mother.
    if (spots.some((p) => Math.hypot(p.x - x, p.z - z) < (size < 0.7 ? 1.15 : 1.75))) continue;
    if (size < 0.7 && Math.hypot(spots.at(-1)!.x - x, spots.at(-1)!.z - z) > 2.3 && i < 600) continue;
    spots.push({ x, z, size, yaw: r() * TAU });
  }
  return spots;
}

function flock(scene: T.Scene, ground: Ground, life: Life) {
  const spots = pasture(ground, 19),
    r = random(88),
    group = new T.Group();
  group.name = 'Sheep';
  const herds = [true, false].map((grazes) => {
    const mine = spots.filter((_, i) => (i % 4 === 1) !== grazes),
      herd = {};
    const meshes = sheep(grazes).children.map((o) => {
      const { geometry, material, castShadow } = o as T.Mesh,
        mesh = new T.InstancedMesh(geometry, material, mine.length);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      mesh.userData.herd = herd;
      group.add(mesh);
      return mesh;
    });
    const places = mine.map(({ x, z, yaw, size }) =>
      new T.Matrix4().compose(new T.Vector3(x, ground.at(x, z).y - 0.01, z), new T.Quaternion().setFromAxisAngle(T.Object3D.DEFAULT_UP, yaw), new T.Vector3(size, size, size)),
    );
    const tints = mine.map(() => new T.Color(0xcfc0a4).multiplyScalar(0.82 + r() * 0.2));
    for (const mesh of meshes) {
      places.forEach((m, i) => mesh.setMatrixAt(i, m));
      if (mesh.material === wool) tints.forEach((c, i) => mesh.setColorAt(i, c));
    }
    return { mine, meshes, places };
  });
  scene.add(group);
  life.adopt(group);
  const gone = new T.Matrix4().makeScale(0, 0, 0);
  // Nobody builds on a sheep.
  return (plots: Plot[]) => {
    for (const { mine, meshes, places } of herds)
      for (const mesh of meshes) {
        mine.forEach(({ x, z }, i) => mesh.setMatrixAt(i, plots.some((p) => contains(p, x, z, 0.7)) ? gone : places[i]));
        mesh.instanceMatrix.needsUpdate = true;
      }
  };
}

const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, side: T.DoubleSide });
// Something that hangs from the line. "half" is half its width at 0 (the top) to 1.
function hanging(high: number, half: (v: number) => number, folds: number) {
  const g = new Surface(),
    n = 14,
    m = 16;
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const v = j / m,
        u = (i / n) * 2 - 1;
      g.points.push(u * half(v), -v * high, 0.03 * v * Math.sin(u * folds + v * 1.4));
      g.tints.push(1, 1, 1);
      if (i && j) {
        const k = j * (n + 1) + i;
        g.indexes.push(k, k - 1, k - n - 2, k, k - n - 2, k - n - 1);
      }
    }
  return g.data();
}
const wash = { x: 34.2, z: 23.7, yaw: 0.12, half: 3.7 };
// No bushes grow here.
export const garden = { plot: rectangle(wash.x, wash.z, 8.6, 3.6, wash.yaw), person: false };
function washing(scene: T.Scene, ground: Ground, life: Life) {
  const b = new Batch(),
    { x, z, yaw, half } = wash,
    level = (u: number, v = 0) => ground.at(x + Math.cos(yaw) * u + Math.sin(yaw) * v, z - Math.sin(yaw) * u + Math.cos(yaw) * v).y - y0,
    y0 = ground.at(x, z).y,
    top = 2.05;
  for (const s of [-1, 1]) {
    const h = level(s * half);
    b.cyl(0x7b6148, [s * half, h + (top + 0.1 - h) / 2 - 0.1, 0], 0.055, top + 0.4 - h, 'y', matte, 10, 0.045);
    b.box(0x7b6148, [s * half, top, 0], [0.09, 0.09, 1.05], matte);
    b.rod(0x7b6148, [s * half, top - 0.42, 0], [s * half, top - 0.03, 0.36], 0.024, matte, 6);
    b.rod(0x7b6148, [s * half, top - 0.42, 0], [s * half, top - 0.03, -0.36], 0.024, matte, 6);
  }
  const sag = (u: number) => top + 0.04 - 0.16 * (1 - (u / half) ** 2);
  for (const d of [-0.42, 0.42])
    b.pipe(0xe9e4d6, Array.from({ length: 13 }, (_, i): V => [((i / 6) - 1) * half, sag((i / 6 - 1) * half), d]), 0.008, matte);
  const shirt = (v: number) => (v < 0.34 ? 0.52 : 0.25 + 0.03 * v),
    trousers = (v: number) => 0.19 + 0.05 * v;
  const line: [number, number, number, (v: number) => number, number, number][] = [
    // Along the line, which of the two, height, half width, folds, color
    [-2.55, 0.42, 1.35, () => 0.86, 7, 0xfaf8f2],
    [-0.72, 0.42, 1.35, () => 0.84, 6, 0xc7d8e6],
    [0.82, 0.42, 0.78, shirt, 5, 0xc8493a],
    [2.05, 0.42, 0.78, shirt, 4, 0xf4efe2],
    [3.0, 0.42, 0.98, trousers, 3, 0x3d5673],
    [-2.9, -0.42, 0.62, () => 0.3, 4, 0xe9c25a],
    [-2.1, -0.42, 0.62, () => 0.3, 5, 0x7fa27b],
    [-0.85, -0.42, 0.98, trousers, 3, 0x6e5a45],
    [0.45, -0.42, 0.78, shirt, 6, 0x8fb0c9],
    [2.0, -0.42, 1.3, () => 0.8, 7, 0xf7dcd4],
  ];
  line.forEach(([u, d, high, wide, folds, color], i) => {
    const y = sag(u);
    b.move({ does: 'sway', at: [u, y, d], axis: 'x', angle: 0.3, seconds: 2.6 + (i % 4) * 0.34, start: i * 0.05, shadow: true }, () =>
      b.move({ does: 'wave', at: [u, y, d], along: [0, -1, 0], axis: 'z', angle: 0.3, wave: 1.25, seconds: 1.05 + (i % 3) * 0.12, start: i * 0.31 }, () =>
        b.add(hanging(high, wide, folds), color, [u, y, d], [1, 1, 1], cloth),
      ),
    );
    for (const s of [-0.78, 0.78]) b.box(0xb08a55, [u + s * wide(0), y + 0.01, d], [0.024, 0.09, 0.03], matte);
  });
  // The basket with what is still to hang
  const [bx, bz] = [1.5, 1.15],
    h = level(bx, bz);
  loft(b, 0xb68b50, [[h, 0.2, 0.15, bx, bz], [h + 0.26, 0.3, 0.22, bx, bz], [h + 0.29, 0.31, 0.23, bx, bz], [h + 0.27, 0.27, 0.19, bx, bz], [h + 0.18, 0.02, 0.02, bx, bz]], 18, matte);
  for (const [dx, dz, c] of [[-0.1, 0, 0xfaf8f2], [0.1, 0.05, 0xc7d8e6], [0.02, -0.07, 0xe7a1a1]]) b.ball(c, [bx + dx, h + 0.27, bz + dz], [0.13, 0.08, 0.1], matte);
  const group = b.build(scene, 'Washing');
  group.position.set(x, y0, z);
  group.rotation.y = yaw;
  life.adopt(group);
  return (plots: Plot[]) => {
    group.visible = !plots.some((p) => [-half, -half / 2, 0, half / 2, half].some((u) => contains(p, x + Math.cos(yaw) * u, z - Math.sin(yaw) * u, 0.9)));
  };
}

const rider: Figure = {
  model: 'passenger',
  coat: 0x4f6f52,
  trousers: 0x4a3c2f,
  hat: 0x8a6a45,
  skin: 0xd6a07a,
  hair: 0x5d3b22,
  height: 1,
  stance: [0.1, 0, 0],
  headYaw: 0.1,
  jaw: 0,
  nose: 1,
};
// Along the lane from the river to the hills, and back
function errand(scene: T.Scene, ground: Ground, life: Life) {
  const points: T.Vector3[] = [];
  for (let x = -17.4; x < 24; x += 2.9) points.push(new T.Vector3(x, 0, 12.4 + Math.sin(x * 0.25) * 1.5));
  for (let z = 8.4; z >= -15; z -= 2.6) points.push(new T.Vector3(road(z), 0, z));
  const lane = new T.CatmullRomCurve3(points, false, 'centripetal').getSpacedPoints(180).map(({ x, z }): V => [x, ground.at(x, z).y, z]),
    way = travel({ path: lane, ends: 'back', speed: 3.7, wait: 2.6, tilt: true, lean: 0.8, start: 0.3 });
  const group = cyclist(scene, rider),
    [x, y, z] = lane[0],
    yaw = Math.atan2(lane[1][0] - x, lane[1][2] - z),
    home = { x, y, z, yaw };
  group.position.set(x, y, z);
  group.rotation.y = yaw;
  life.figure(group, way);
  // A building on the lane ends the ride.
  return (plots: Plot[]) => {
    const blocked = lane.some(([u, , v]) => plots.some((p) => contains(p, u, v, 0.45)));
    life.settle(group, home, blocked ? undefined : way);
    group.visible = !plots.some((p) => contains(p, x, z, 1));
    if (blocked) {
      group.position.set(x, y, z);
      group.rotation.set(0, yaw, 0);
    }
  };
}

export function scenes(scene: T.Scene, ground: Ground, life: Life) {
  const clear = [flock(scene, ground, life), washing(scene, ground, life), errand(scene, ground, life)];
  return (items: Copy[]) => {
    const plots = items.filter((c) => c.pose).map((c) => footprint(c, c.pose!));
    for (const f of clear) f(plots);
  };
}

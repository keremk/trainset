// Trees, blossom, bushes and grass. They use the app's own leaves, so that they take
// light the same way as the planting on the built-in layouts.
import * as T from 'three';
import { Batch, Surface, TAU, random, texture } from '../render/kit.ts';
import { broadleaf, plantGroves, roughBark } from '../world/foliage.ts';
import { grass as blades } from '../world/meadow.ts';
import { leafSurface } from '../world/leaves.ts';
import type { Plant } from '../world/habitat.ts';
import { leafKinds } from '../render/season-kinds.ts';
import { rgb, type Paint } from './ground.ts';

export type TreeKind = 'spruce' | 'broadleaf' | 'blossom' | 'bush' | 'shrub';
export interface Tree {
  x: number;
  z: number;
  y?: number;
  kind?: TreeKind;
  // Height and width of the crown in metres
  h?: number;
  w?: number;
  turn?: number;
  color?: Paint;
  // Brightness, about 0.6 to 1.1
  light?: number;
  // Keep the full height next to a track, where it can hide a passing train
  tall?: boolean;
}
export type Grown = Required<Omit<Tree, 'color' | 'tall'>> & { color?: Paint };
const greens: Record<TreeKind, number[]> = {
  spruce: [0x5f7a45, 0x6b8450, 0x55713f],
  broadleaf: [0x86a04a, 0x94aa52, 0x74923f, 0xa1ae58],
  blossom: [0xf9e3ea, 0xf6d6e0, 0xfbecf0, 0xf3cbd8],
  bush: [0x7d9446, 0x8c9c4c, 0x6d8740],
  shrub: [0x84963f, 0x96a04e],
};
const ink = new T.Color();
const onLand = <M extends T.Material>(m: M) => Object.assign(m, { defines: { ON_LAND: '' } });

export function drawTrees(trees: Grown[], snow: boolean) {
  const out = new T.Scene(),
    rnd = random(5077);
  const pick = (list: number[]) => list[Math.floor(rnd() * list.length)];
  const planted = trees
    .filter((t) => t.kind !== 'blossom')
    .map((t): Plant => {
      const kind =
        t.kind === 'spruce' || snow
          ? Math.floor(rnd() * 3)
          : t.kind === 'broadleaf'
            ? 3 + Math.floor(rnd() * 2)
            : t.kind === 'bush'
              ? 5
              : 6;
      const tint = t.color !== undefined ? ink.setRGB(...rgb(t.color)).getHex() : snow ? 0xe4eeec : pick(greens[t.kind]);
      return { x: t.x, y: t.y, z: t.z, h: t.h, w: t.w, angle: t.turn, kind, tint, light: t.light } as Plant;
    });
  const woody = (p: Plant) => p.kind < 5;
  const treesOnly = planted.filter(woody), bushes = planted.filter((p) => !woody(p));
  // Keep the small patches in dense forests, but don't submit a separate
  // draw call for every isolated shrub along a railway cutting.
  const span = (plants: Plant[], size: number, wider: number) => {
    const patches = new Set(plants.map((p) => [p.kind, Math.floor(p.x / size), Math.floor(p.z / size)].join('/')));
    return plants.length < patches.size * 10 ? wider : size;
  };
  plantGroves(out, { trees: treesOnly, bushes }, snow, {
    trees: span(treesOnly, 47, 74),
    bushes: span(bushes, 23, 68),
  });
  const blooming = trees.filter((t) => t.kind === 'blossom');
  if (blooming.length) blossom(out, blooming, pick);
  for (const mesh of out.children) {
    mesh.userData.plants = true;
    onLand((mesh as T.Mesh).material as T.Material);
  }
  return out.children.slice();
}

// Cherry, plum or almond in bloom: the branches of a broadleaf tree with flowers on them
let bloom: T.Texture | undefined;
function flowers() {
  return texture(384, 384, (c) => {
    const r = random(4177);
    const ink = (v: number, pink: number) =>
      'rgb(' + Math.min(255, v) + ',' + Math.min(255, v * (1 - 0.2 * pink)) + ',' + Math.min(255, v * (1 - 0.08 * pink)) + ')';
    c.lineCap = 'round';
    c.strokeStyle = ink(70, 0);
    const spray: [number, number][] = [];
    for (let i = 0; i < 13; i++) {
      const side = i % 2 ? 1 : -1,
        t = (i + r()) / 13,
        y = 372 - 300 * t,
        reach = (60 + r() * 92) * (0.35 + 0.65 * Math.sin(Math.PI * (0.12 + 0.8 * t)));
      const u = 192 + reach * side,
        v = y - 20 - r() * 58;
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(192, y);
      c.quadraticCurveTo(192 + reach * side * 0.5, y - 6, u, v);
      c.stroke();
      for (let k = 0; k < 9; k++) {
        const f = 0.12 + (k / 8) * 0.95;
        spray.push([192 + reach * side * f, y + (v - y) * f * f]);
      }
    }
    for (const [x, y] of spray)
      for (let k = 0; k < 7; k++) {
        const a = r() * TAU,
          d = r() * 20,
          px = x + Math.cos(a) * d,
          py = y + Math.sin(a) * d * 0.8,
          size = 4.2 + r() * 3.4,
          light = 168 + r() * 86;
        for (let q = 0; q < 5; q++) {
          const b = a + (q * TAU) / 5;
          c.fillStyle = ink(light * (0.88 + r() * 0.16), 0.35 + r() * 0.5);
          c.beginPath();
          c.ellipse(px + Math.cos(b) * size * 0.66, py + Math.sin(b) * size * 0.66, size * 0.62, size * 0.46, b, 0, TAU);
          c.fill();
        }
        c.fillStyle = ink(light * 0.7, 2.2);
        c.beginPath();
        c.arc(px, py, size * 0.24, 0, TAU);
        c.fill();
      }
  });
}
function blossom(out: T.Scene, trees: Grown[], pick: (list: number[]) => number) {
  const skin = leafSurface((bloom ??= flowers()), leafKinds.blossom),
    bark = roughBark(),
    place = new T.Object3D();
  for (let kind = 0; kind < 2; kind++) {
    const crown = new Surface(),
      wood = new Batch();
    broadleaf(crown, wood, 11 + kind);
    const leaf = crown.data(),
      trunk = (wood.build(new T.Group(), 'Trunk').children[0] as T.Mesh).geometry;
    for (const group of regions(trees.filter((_, i) => i % 2 === kind), 60)) {
      const leaves = new T.InstancedMesh(leaf, skin, group.length),
        trunks = new T.InstancedMesh(trunk, bark, group.length);
      group.forEach((t, i) => {
        // Cherry trees fork low and spread wide.
        place.position.set(t.x, t.y - t.h * 0.13, t.z);
        place.rotation.y = t.turn;
        place.scale.set(t.w * 1.12, t.h * 1.13, t.w * 1.12);
        place.updateMatrix();
        leaves.setMatrixAt(i, place.matrix);
        trunks.setMatrixAt(i, place.matrix);
        if (t.color !== undefined) ink.setRGB(...rgb(t.color));
        else ink.set(pick(greens.blossom));
        leaves.setColorAt(i, ink.multiplyScalar(t.light));
      });
      leaves.name = 'Blossom';
      leaves.renderOrder = 4;
      trunks.name = 'Tree trunks';
      for (const mesh of [trunks, leaves]) {
        mesh.castShadow = mesh.receiveShadow = true;
        out.add(mesh);
      }
    }
  }
}
export function regions<P extends { x: number; z: number }>(points: P[], size = 47) {
  const squares = new Map<number, P[]>();
  for (const p of points) {
    const key = Math.floor(p.x / size) * 100_003 + Math.floor(p.z / size);
    if (!squares.has(key)) squares.set(key, []);
    squares.get(key)!.push(p);
  }
  return squares.values();
}

export interface Tuft {
  x: number;
  y: number;
  z: number;
  h: number;
  w: number;
  turn: number;
  dx: number;
  dz: number;
  // How far the wind has bent it
  lean: number;
  color: [number, number, number];
}
// Tufts of grass. The app draws fewer of them the farther away the camera is.
export function drawGrass(tufts: Tuft[]) {
  const b = new Surface();
  for (let i = 0; i < 3; i++) {
    const u = i * 0.5,
      r = u - 0.5,
      z = i === 1 ? -0.118 : 0.135;
    b.points.push(r, -0.154, z, r * 1.17, 1, z + 0.087);
    b.uv.push(u, 0, u, 1);
    b.normals.push(r * 0.35, 1.71, z, r * 0.35, 1.71, z);
    b.tints.push(0.72, 0.8, 0.62, 1.98, 1.93, 2.2);
    if (i > 0) {
      const k = i * 2;
      b.indexes.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }
  const blade = b.data(),
    skin = onLand(leafSurface(blades(), leafKinds.grass)),
    matrix = new T.Matrix4();
  return [...regions(tufts, 18)].map((group) => {
    const patch = new T.InstancedMesh(blade, skin, group.length);
    patch.instanceColor = new T.InstancedBufferAttribute(new Float32Array(group.length * 3), 3);
    group.forEach((t, i) => {
      const u = Math.cos(t.turn) * t.w,
        v = Math.sin(t.turn) * t.w;
      // Stand on the slope, but grow upwards.
      // prettier-ignore
      matrix.set(
        u, (t.lean - 0.41 * t.dx) * t.h, -v, t.x,
        t.dx * u + t.dz * v, t.h, t.dz * u - t.dx * v, t.y - 0.02,
        v, (0.11 - 0.41 * t.dz) * t.h, u, t.z,
        0, 0, 0, 1,
      );
      patch.setMatrixAt(i, matrix);
      patch.instanceColor!.setXYZ(i, ...t.color);
    });
    patch.name = 'Grass';
    patch.receiveShadow = true;
    patch.renderOrder = 5;
    patch.userData.plants = true;
    patch.userData.fade = 37;
    return patch;
  });
}

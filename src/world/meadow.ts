import * as T from 'three';
import { Surface, TAU, random, clamp, smooth, texture } from '../render/kit.ts';
import { riverY, path, noise } from './fields.ts';
import { cell, builtUp, railwayDistance, type Ground } from './habitat.ts';
import { wildflowers } from './wildflowers.ts';
import { leafKinds } from '../render/season-kinds.ts';
import { leafSurface } from './leaves.ts';

export function grass() {
  // Paint grouped, curved blades and a few fine seed heads. Long stems are
  // sparse above a dense root mat. Ambient shade also varies with height.
  return texture(384, 192, (c) => {
    const rn = random(89633);
    for (let i = 0; i < 41; i++) {
      const origin = 18 + rn() * 348,
        h = (69 + rn() * 114) * (1 - 0.66 * ((origin - 192) / 192) ** 2);
      const wind = rn() * 81 - 40 + (origin - 192) * 0.157;
      for (let j = 0; j < 9; j++) {
        const x = origin + rn() * 32 - 16,
          len = (0.24 + rn() * 0.79) * h;
        const tip = x + wind + (rn() - 0.5) * len * 1.41,
          top = 193 - len;
        const arc = (tip - x) * (0.21 + rn() * 0.29);
        const lum = 106 + rn() * 149,
          w = 0.81 + rn() * 1.42;
        c.fillStyle = 'rgb(' + lum + ',' + Math.min(255, lum * 1.03) + ',' + lum * 0.89 + ')';
        c.beginPath();
        c.moveTo(x - w, 193);
        c.quadraticCurveTo(x + arc - w * 0.73, top + len * 0.34, tip, top);
        c.quadraticCurveTo(x + arc + w * 0.71, top + len * 0.33, x + w, 193);
        c.fill();
        if (j === 0 && len > 78) {
          c.strokeStyle = '#f8e696';
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(tip, top);
          c.lineTo(tip + (tip - x) * 0.12, top - 12);
          c.stroke();
        }
      }
    }
  });
}

const width = 11;
function buildMeadow(scene: T.Scene, ground: Ground) {
  const b = new Surface();
  // Bend the ribbon in plan so it has depth even when seen from its end.
  for (let i = 0; i < 3; i++) {
    const u = i * 0.5,
      r = u - 0.5,
      z = i === 1 ? -0.118 : 0.135;
    b.points.push(r, -0.154, z, r * 1.17, 1, z + 0.087);
    b.uv.push(u, 0, u, 1);
    b.normals.push(r * 0.35, 1.71, z, r * 0.35, 1.71, z);
    b.tints.push(0.119, 0.18, 0.11, 1.98, 1.93, 2.36);
    if (i > 0) {
      const k = i * 2;
      b.indexes.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }
  const blade = b.data(),
    mat = leafSurface(grass(), leafKinds.grass);
  const colour = new T.Color(),
    straw = new T.Color(0xb29c59),
    moss = new T.Color(0x647738);
  const rn = random(41991);
  const tiles = new Map<number, number[]>();
  const matrix = new T.Matrix4();
  // Give the narrow strip between the coping and ballast its own short
  // weeds. Their roots stay clear of both the wall and the sleepers.
  const scattered = 154000,
    verge = 450,
    underTree = 34;
  // Stage each accepted tuft once. Only small integer IDs go into the
  // spatial bins, avoiding thousands of resizes of ordinary number arrays.
  const limit = scattered + verge + ground.roots.length * underTree;
  const transforms = new Float32Array(16 * limit),
    colors = new Float32Array(3 * limit);
  let count = 0;
  function plant(tile: number[]) {
    matrix.toArray(transforms, count * 16);
    colour.toArray(colors, count * 3);
    tile.push(count++);
  }
  for (let i = 0; i < scattered + verge; i++) {
    const wall = i >= scattered;
    const x = wall ? -17.6 + rn() * 39.27 : rn() * 159.3 - 79.65;
    const z = wall ? 30.754 + rn() * 0.313 : rn() * 91.3 - 45.65;
    const d = railwayDistance(x, z);
    if (d < 1.835 || builtUp(x, z) || path(x, z) < 1.17 + rn() * 0.42) continue;
    const sample = ground.at(x, z);
    const slopeSize = Math.hypot(sample.dx, sample.dz);
    if (sample.y < riverY + 0.02 || sample.rock > 0.13 + 0.4 * rn() || slopeSize > 0.74) continue;
    const shade = sample.cover * 0.28 + sample.contact * 0.35;
    const slopeWeight = smooth(0.19, 0.82, slopeSize);
    const flock = noise(0.84 * x, 0.84 * z);
    const growth = clamp(0.18 + 0.73 * flock + 0.49 * sample.moisture - shade);
    if (d > 4.6 && rn() > growth + 0.17) continue;
    if (slopeWeight + sample.cover > 0.78 && flock < 0.58) continue;
    const key = cell(x, z, width);
    if (!tiles.has(key)) tiles.set(key, []);
    const tile = tiles.get(key)!;
    const height =
      (wall ? 0.19 + 0.29 * rn() ** 2 : 0.225 + 0.314 * rn() ** 2) *
      (0.5 + 0.76 * growth) *
      (0.65 + 0.35 * smooth(1.87, 2.62, d));
    const spread = (wall ? 0.19 + rn() * 0.26 : 0.74 + rn() * 0.46) * (1 - 0.55 * slopeWeight);
    const angle = wall ? rn() * 0.48 - 0.24 : TAU * rn();
    const u = Math.cos(angle) * spread,
      v = Math.sin(angle) * spread;
    const slope = sample.dx * u + sample.dz * v,
      across = sample.dz * u - sample.dx * v;
    const y = sample.y - 0.017 - 0.025 * slopeWeight;
    const lean = (rn() - 0.41) * 0.54;
    matrix.set(
      u,
      height * (lean - 0.41 * sample.dx),
      -v,
      x,
      slope,
      height,
      across,
      y,
      v,
      height * (0.11 - 0.41 * sample.dz),
      u,
      z,
      0,
      0,
      0,
      1,
    );
    colour
      .copy(straw)
      .lerp(
        moss,
        clamp(
          (sample.moisture - 0.26) * 1.84 +
            rn() * 0.5 +
            0.108 +
            0.36 * slopeWeight +
            0.26 * sample.cover,
        ),
      );
    colour.multiplyScalar(
      (0.49 + rn() * 0.79) * (1 - 0.83 * shade) * (1 - 0.29 * slopeWeight) * (wall ? 0.71 : 1),
    );
    plant(tile);
  }
  // Soft, narrow clumps can cling to banks that taller meadow grass avoids.
  for (const root of ground.roots)
    for (let i = 0; i < underTree; i++) {
      const a = TAU * rn(),
        r = 0.25 + rn() ** 0.88 * 2.7;
      const x = root.x + Math.sin(a) * r,
        z = root.z + Math.cos(a) * r;
      const site = ground.at(x, z);
      if (
        site.y < riverY + 0.07 ||
        builtUp(x, z) ||
        railwayDistance(x, z) < 2.05 ||
        path(x, z) < 1.17 ||
        site.rock > 0.48
      )
        continue;
      const tile = tiles.get(cell(x, z, width));
      if (!tile) continue;
      const angle = Math.atan2(-site.dx, site.dz) + rn() * 0.99 - 0.49;
      const s = 0.27 + 0.24 * rn(),
        h = 0.11 + 0.186 * rn(),
        u = s * Math.cos(angle),
        v = s * Math.sin(angle);
      matrix.set(
        u,
        -site.dx * 0.14 * h,
        -v,
        x,
        site.dx * u + site.dz * v,
        h,
        site.dz * u - site.dx * v,
        site.y - 0.029,
        v,
        -site.dz * 0.14 * h,
        u,
        z,
        0,
        0,
        0,
        1,
      );
      colour
        .copy(straw)
        .lerp(moss, 0.3 + 0.7 * rn())
        .multiplyScalar((0.58 + 0.52 * rn()) * (1 - 0.63 * site.contact));
      plant(tile);
    }
  const batches: T.InstancedMesh[] = wildflowers(scene, ground);
  for (const tile of tiles.values()) {
    const patch = new T.InstancedMesh(blade, mat, tile.length);
    patch.instanceColor = new T.InstancedBufferAttribute(new Float32Array(tile.length * 3), 3);
    for (let i = 0; i < tile.length; i++) {
      const index = tile[i];
      for (let j = 0; j < 16; j++) patch.instanceMatrix.array[i * 16 + j] = transforms[index * 16 + j];
      for (let j = 0; j < 3; j++) patch.instanceColor.array[i * 3 + j] = colors[index * 3 + j];
    }
    patch.name = 'Tufts';
    patch.receiveShadow = true;
    patch.renderOrder = 5;
    patch.computeBoundingSphere();
    batches.push(patch);
    scene.add(patch);
  }
  return batches;
}

export function meadow(scene: T.Scene, ground: Ground) {
  // Retain only the final meshes in the frame callback, leaving the staging
  // buffers and the terrain samples free to be collected after construction.
  const batches = buildMeadow(scene, ground);
  return (camera: T.PerspectiveCamera) => {
    for (const patch of batches) {
      const bounds = patch.boundingSphere!;
      const near = camera.position.distanceTo(bounds.center) - bounds.radius;
      const density = smooth(37, 13, near);
      patch.count = Math.round(patch.instanceMatrix.count * density);
      patch.visible = patch.count > 0;
    }
  };
}

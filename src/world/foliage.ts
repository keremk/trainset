import * as T from 'three';
import { contains, type Plot } from './plots.ts';
import { Batch, Surface, TAU, random, texture, type V } from '../render/kit.ts';
import { leafKinds } from '../render/season-kinds.ts';
import { cell, type Ground, type Plant } from './habitat.ts';
import { card, leafSurface, sprig } from './leaves.ts';
import { meadow } from './meadow.ts';

// The buried end is wide enough to show a few root flares where
// the trunk meets sloping ground. Reuse it with the bark on each tree.
function foot(wood: Batch, radius: number, col: number) {
  const g = new T.CylinderGeometry(0.83, 2.1, 10, 12, 2, true);
  const position = g.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      z = position.getZ(i),
      y = position.getY(i);
    const u = Math.atan2(x, z);
    const flare = y > 0 ? 1 : 0.91 + 0.21 * Math.sin(u * 5) + 0.11 * Math.cos(u * 3);
    position.setXYZ(i, x * flare, y < 0 ? -9 : y * 0.72, z * flare);
  }
  g.computeVertexNormals();
  wood.add(g, col, [0, 0.008, 0], [radius, radius, radius]);
}

// All dimensions here are fractions of the tree's mature height.
// A bough has a shallow upper fan and a hanging skirt on one side.
function spruce(model: Surface, wood: Batch, seed: number) {
  const rn = random(8643 + seed),
    size = 0.198 + rn() * 0.059,
    start = 0.17 + rn() * 0.08;
  const rows = 17 + seed;
  foot(wood, 0.0116, 0x68462e);
  wood.cyl(0x71533d, [0, 0.423, 0], 0.0128, 1.132, 'y', undefined, 8, 0.0011);
  for (let i = 0; i < rows; i++) {
    const f = 1 - (1 - i / rows) ** 1.25,
      y = start + (0.967 - start) * f;
    const count = Math.floor(8.7 - f * 4 + rn()),
      offset = TAU * rn();
    for (let j = 0; j < count; j++) {
      const a = offset + (TAU * (j + 0.45 * rn())) / count,
        x = Math.cos(a),
        z = Math.sin(a);
      const len = size * (1.05 - f) ** 0.84 * (0.73 + rn() * 0.54) * (0.98 + 0.086 * Math.sin(f * 4.9));
      const dy = len * (0.56 * f - 0.55 + rn() * 0.44),
        w = len * (0.62 + rn() * 0.42);
      const root: V = [0, y + rn() * 0.024, 0];
      const norm: V = [x * 0.68, 0.65, z * 0.68];
      const light = (0.64 + rn() * 0.88) * (0.77 + 0.49 * f);
      const roll = (rn() - 0.5) * 0.9;
      card(
        model,
        root,
        [w * z, w * roll, -w * x],
        [len * x, dy + len * 0.05, len * z],
        norm,
        light,
        0.22,
      );
      const s = j % 2 ? 1 : -1;
      card(
        model,
        [0, root[1] - 0.006, 0],
        [w * z * 0.39, w * 0.78 * s, -w * x * 0.39],
        [len * x * 0.99, dy + len * 0.016, len * z * 0.99],
        norm,
        light * 0.89,
        0.21,
      );
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = (TAU * i) / 6,
      x = Math.cos(a),
      z = Math.sin(a);
    card(
      model,
      [0, 0.912, 0],
      [0.039 * z, 0, -0.039 * x],
      [x * 0.028, 0.059 + rn() * 0.031, z * 0.028],
      [x, 0.75, z],
      1.24,
      0.42,
    );
  }
}

// Each fork carries several smaller fans. Leaving space between forks
// keeps sky and branches visible through the irregular edge of the crown.
export function broadleaf(model: Surface, wood: Batch, seed: number) {
  const rn = random(5431 + seed);
  foot(wood, 0.0161, 0x604432);
  wood.cyl(0x6a5240, [0, 0.262, 0], 0.018, 0.81, 'y', undefined, 8, 0.005);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.39996,
      u = i / 13;
    const r = (0.18 + 0.072 * rn()) * Math.sqrt(1 - (1.26 * u - 0.32) ** 2);
    const x = r * Math.cos(a),
      z = r * Math.sin(a),
      y = 0.416 + u * 0.396 + 0.074 * rn();
    const fork: V = [x * 0.62, y - 0.06, z * 0.62];
    wood.rod(0x62503e, [0, 0.192 + 0.39 * u, 0], fork, 0.0077 - u * 0.004, undefined, 5);
    for (let j = 0; j < 3; j++) {
      const b = a + (j - 1) * 0.84;
      const tip: V = [
        fork[0] + Math.cos(b) * r * 0.43,
        fork[1] + 0.045 + 0.082 * rn(),
        fork[2] + Math.sin(b) * r * 0.43,
      ];
      wood.rod(0x59402a, fork, tip, 0.0031, undefined, 4);
      const lum = (0.66 + 0.39 * u) * (0.64 + rn() * 0.65);
      for (let k = 0; k < 6; k++) {
        const f = b + k * 2.4,
          dx = Math.sin(f),
          dz = Math.cos(f);
        const w = 0.159 + rn() * 0.085,
          h = 0.068 + rn() * 0.094;
        const span = 0.053 + rn() * 0.094;
        const normal: V = [tip[0] + dx * 0.134, 0.116 + rn() * 0.171, tip[2] + dz * 0.134];
        card(
          model,
          [tip[0], tip[1] - 0.026, tip[2]],
          [w * dz, (rn() - 0.5) * w * 1.35, -w * dx],
          [dx * span, h - 0.101 * rn() + 0.028 * u, dz * span],
          normal,
          lum * (0.99 + rn() * 0.39),
          0.39,
        );
      }
    }
  }
}

function shrub(model: Surface, low = false) {
  const rn = random(9632);
  const count = low ? 7 : 21;
  for (let i = 0; i < count; i++) {
    const a = 2.4 * i,
      x = Math.cos(a),
      z = Math.sin(a);
    const f = i / count,
      l = (0.22 + rn() * 0.25) * (1 - f) ** 0.56;
    const w = (low ? 0.43 : 0.26) + rn() * 0.32;
    card(
      model,
      [x * 0.05, -0.1, z * 0.05],
      [z * w, w * (rn() - 0.5), -x * w],
      [x * l, 0.29 + 0.42 * f + rn() * 0.279, z * l],
      [x * 0.67, 0.51 + f * 0.42, z * 0.67],
      0.72 + rn() * 0.85,
      0.24,
    );
  }
}

export function roughBark() {
  const rn = random(1899);
  const map = texture(128, 512, (c) => {
    c.fillStyle = '#b9b3a5';
    c.fillRect(0, 0, 128, 512);
    for (let i = 0; i < 3200; i++) {
      const x = rn() * 128,
        y = rn() * 571 - 58;
      c.strokeStyle = rn() > 0.49 ? 'rgba(26,22,18,.29)' : 'rgba(255,244,227,.38)';
      c.lineWidth = 0.44 + rn() * 3;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + rn() * 4 - 2, y + 2 + rn() ** 2 * 61);
      c.stroke();
    }
  });
  return new T.MeshLambertMaterial({ map, vertexColors: true });
}

export function foliage(scene: T.Scene, ground: Ground, plants: { trees: Plant[]; bushes: Plant[] }) {
  return Object.assign(meadow(scene, ground), { clear: plantGroves(scene, plants) });
}

export function plantGroves(
  scene: T.Scene,
  plants: { trees: Plant[]; bushes: Plant[] },
  winter = false,
  patch = { trees: 47, bushes: 23 },
) {
  const chunks: {
    plants: Plant[];
    draw: T.InstancedMesh[];
    matrices: Float32Array;
    hidden: Set<number>;
  }[] = [];
  const fir = leafSurface(sprig(true, winter), winter ? leafKinds.frosted : leafKinds.needles),
    twigs = winter ? undefined : sprig(false),
    oak = twigs ? leafSurface(twigs) : fir,
    // A shrub has no trunk to show in winter, so it keeps its twigs.
    shrubs = twigs ? leafSurface(twigs, leafKinds.shrub) : fir;
  const bark = roughBark();
  const obj = new T.Object3D(),
    tint = new T.Color();
  for (let kind = 0; kind <= (winter ? 2 : 6); kind++) {
    const model = new Surface(),
      wood = new Batch();
    if (kind < 3) spruce(model, wood, kind);
    else if (kind < 5) broadleaf(model, wood, kind);
    else shrub(model, kind === 6);
    const leaf = model.data();
    const trunk = kind < 5 ? (wood.build(new T.Group(), 'Trunk').children[0] as T.Mesh).geometry : null;
    const groups = new Map<number, Plant[]>();
    for (const plant of kind >= 5 ? plants.bushes : plants.trees) {
      if (plant.kind !== kind) continue;
      const key = cell(plant.x, plant.z, kind < 5 ? patch.trees : patch.bushes);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(plant);
    }
    for (const group of groups.values()) {
      const leaves = new T.InstancedMesh(leaf, kind < 3 ? fir : kind < 5 ? oak : shrubs, group.length);
      const trunks = trunk ? new T.InstancedMesh(trunk, bark, group.length) : null;
      group.forEach(({ x, y, z, h, w, angle, light, tint: ink }, i) => {
        obj.position.set(x, y, z);
        obj.rotation.y = angle;
        obj.scale.set(w, h, w);
        obj.updateMatrix();
        leaves.setMatrixAt(i, obj.matrix);
        leaves.setColorAt(i, tint.set(ink).multiplyScalar(light));
        trunks?.setMatrixAt(i, obj.matrix);
      });
      if (trunks) {
        trunks.name = 'Tree trunks';
        trunks.receiveShadow = trunks.castShadow = true;
        scene.add(trunks);
      }
      leaves.name = kind < 5 ? 'Groves' : 'Understory';
      leaves.renderOrder = 4;
      leaves.receiveShadow = leaves.castShadow = true;
      scene.add(leaves);
      chunks.push({
        plants: group,
        draw: trunks ? [leaves, trunks] : [leaves],
        matrices: new Float32Array(leaves.instanceMatrix.array),
        hidden: new Set(),
      });
    }
  }
  // Only update plants touched by a move. Keep the original matrices so
  // cancelling a preview or removing a house restores the underlying planting.
  const clear = (plots: { plot: Plot; person: boolean }[]) => {
    for (const { plants, draw, matrices, hidden } of chunks) {
      const cover = plots.filter((area) => !area.person || draw.length === 1);
      if (!cover.length && !hidden.size) continue;
      for (let i = 0; i < plants.length; i++) {
        const { x, z, kind, w } = plants[i];
        const hide = cover.some(({ plot, person }) =>
          contains(plot, x, z, person ? 0.03 : kind < 5 ? 0.92 + w * 0.21 : 0.39),
        );
        if (hide === hidden.has(i)) continue;
        if (hide) hidden.add(i);
        else hidden.delete(i);
        for (const mesh of draw) {
          // Preserve the original culling bounds even on a saved, populated board.
          if (!mesh.boundingSphere) mesh.computeBoundingSphere();
          const attr = mesh.instanceMatrix;
          if (hide) attr.array[i * 16 + 13] = -1000;
          else attr.array[i * 16 + 13] = matrices[i * 16 + 13];
          attr.needsUpdate = true;
        }
      }
    }
  };
  return clear;
}

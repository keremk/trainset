import * as T from 'three';
import { Batch, Surface, blackIron, metal, random } from '../render/kit.ts';
import {
  length,
  offset,
  track,
  railTop,
  railSpacing,
  railHeadWidth,
  siding,
  type Frame,
} from '../railway/line.ts';
import { tagged } from '../render/season-kinds.ts';
import { pebbles } from './materials.ts';
import { ballast, sleeperWood } from './ballast.ts';

export function rails(scene: T.Scene) {
  const bed = pebbles(),
    ties = sleeperWood();
  const metalTop = new T.MeshStandardMaterial({
    color: 0xd7cfbf,
    roughness: 0.287,
    metalness: 0.712,
    envMap: scene.environment,
    envMapIntensity: 0.794,
    vertexColors: true,
  });
  const rust = new T.MeshStandardMaterial({
    color: 0x6d4730,
    roughness: 0.57,
    metalness: 0.31,
    vertexColors: true,
  });
  for (const m of [bed, metalTop, rust]) tagged(m, 'track');
  const b = new Batch();
  const rnd = random(941);
  const tie = new Batch();
  tie.box(0x695343, [0, 0.337, 0], [0.257, 0.174, 2.618], ties);
  for (const sign of [-1, 1]) {
    tie.box(0x4d3e31, [0, 0.424, (sign * railSpacing) / 2], [0.21, 0.04, 0.388], blackIron);
    for (const f of [-1, 1]) {
      const z = sign * (railSpacing / 2 + 0.132 * f);
      tie.box(0x44332a, [0, 0.458, z], [0.107, 0.046, 0.09], blackIron);
      tie.cyl(0x877566, [0, 0.491, z], 0.034, 0.046, 'y', metal, 6);
    }
  }
  const sleeper = tie.build(new T.Group(), 'Sleeper').children as T.Mesh[];
  const pose = new T.Object3D(),
    tone = new T.Color();
  function run(line: (s: number) => Frame, len: number, branch = false) {
    // Sweep each continuous rail section. Widths are transverse offsets from track center.
    function profile(strip: number[][], material: T.Material, start = 0) {
      const count = Math.ceil((len - start) / 0.64),
        n = strip.length;
      const g = new Surface();
      for (let i = 0; i <= count; i++) {
        const s = start + ((len - start) * i) / count,
          p = line(s);
        for (let j = 0; j < n; j++) {
          const [l, h, v = 1] = strip[j],
            pt = offset(p, l);
          g.points.push(pt.x, h, pt.z);
          g.tints.push(v, v, v);
          g.uv.push(s / 5, l / 5);
          const k = i * n + j;
          if (i && j) g.indexes.push(k - n - 1, k - n, k, k - n - 1, k, k - 1);
        }
      }
      const mesh = new T.Mesh(g.data(), material);
      mesh.receiveShadow = true;
      mesh.castShadow = material === rust;
      scene.add(mesh);
    }
    profile(
      [
        [-1.987, -0.088, 0.68],
        [-1.398, 0.275],
        [-0.944, 0.303, 0.85],
        [-0.47, 0.294, 0.73],
        [0.47, 0.294, 0.73],
        [0.944, 0.303, 0.85],
        [1.398, 0.275],
        [1.987, -0.088, 0.68],
      ].map((p) => [p[0], p[1] + (branch ? 0.009 : 0), p[2]]),
      bed,
      branch ? 3.32 : 0,
    );
    for (const dir of [-1, 1]) {
      const z = (dir * railSpacing) / 2,
        start = branch ? (dir > 0 ? 1.5 : 2.6) : 0;
      const h = railTop + (branch ? 0.003 : 0);
      profile(
        [
          [-0.097, 0.42],
          [-0.097, 0.455],
          [-0.023, 0.479],
          [-0.023, 0.55],
          [-railHeadWidth / 2, 0.554],
          [-railHeadWidth / 2, h - 0.017],
          [railHeadWidth / 2, h - 0.017],
          [railHeadWidth / 2, 0.554],
          [0.023, 0.55],
          [0.023, 0.479],
          [0.097, 0.455],
          [0.097, 0.42],
        ].map(([u, v]) => [z + u, v]),
        rust,
        start,
      );
      profile(
        [
          [-railHeadWidth / 2, h - 0.017],
          [-0.048, h - 0.002],
          [-0.036, h + 0.005],
          [0.036, h + 0.005],
          [0.048, h - 0.002],
          [railHeadWidth / 2, h - 0.017],
        ].map(([u, v]) => [z + u, v]),
        metalTop,
        start,
      );
    }
    const count = Math.round(len / 0.654);
    // Reuse a single sleeper assembly in short sections.
    // The camera can reject a whole section on the other side of the table.
    const perSection = Math.ceil(24 / 0.654);
    for (let start = 0; start < count; start += perSection) {
      const end = Math.min(count, start + perSection);
      const kits = sleeper.map(
        (piece) => new T.InstancedMesh(piece.geometry, piece.material, end - start),
      );
      let placed = 0;
      for (let i = start; i < end; i++) {
        const d = ((i + 0.5) * len) / count;
        if (branch && d < 6.2) continue;
        const p = line(d);
        pose.position.set(p.x, branch ? 0.006 : 0, p.z);
        pose.rotation.y = -Math.atan2(p.dz, p.dx);
        pose.updateMatrix();
        tone.setScalar(0.63 + rnd() * 0.77);
        for (const set of kits) {
          set.setMatrixAt(placed, pose.matrix);
          if (set.material === ties) set.setColorAt(placed, tone);
        }
        placed++;
      }
      for (const set of kits) {
        set.name = 'Sleepers and ironwork';
        set.count = placed;
        set.receiveShadow = true;
        set.castShadow = set.material === ties;
        scene.add(set);
      }
    }
    ballast(scene, line, len, branch);
  }
  run(track, length);
  run(siding, 46, true);
  for (const s of [-1, 1]) {
    b.rod(0x242622, [30.5, 0.57, -27.2 + s * 0.73], [31.8, 1.42, -27.2 + s * 0.73], 0.103, blackIron);
    b.box(0x242622, [31.8, 0.93, -27.2 + s * 0.73], [0.17, 1.12, 0.148]);
  }
  b.box(0xb22f1c, [31.67, 1.361, -27.2], [0.273, 0.391, 2.814]);
  b.build(scene, 'Siding buffers');
}

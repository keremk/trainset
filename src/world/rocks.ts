import * as T from 'three';
import { Surface, random, clamp, smooth, TAU } from '../render/kit.ts';
import { height, path, noise, bank, flatSite } from './fields.ts';
import { distanceToTrack } from '../railway/line.ts';
import { granules } from './materials.ts';

// Small layers of weathered stone on exposed slopes and in the two cuttings.
// Vertices are displaced in local space so adjacent faces still meet at the edges.
export function outcrops(scene: T.Scene) {
  const rng = random(2476),
    rock = new T.DodecahedronGeometry(1, 0);
  const pts = rock.attributes.position;
  // Share the corners within each rock. Reuse this topology for every irregular slab.
  const corners = new Map<string, number>(),
    vertices: T.Vector3[] = [],
    index: number[] = [];
  for (let i = 0; i < pts.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(pts, i);
    const key = v
      .toArray()
      .map((n) => n.toFixed(5))
      .join(',');
    if (!corners.has(key)) {
      corners.set(key, vertices.length);
      vertices.push(v);
    }
    index.push(corners.get(key)!);
  }
  const layer = new Surface(),
    c = new T.Color();
  const tints = [0x887661, 0x89796c, 0x776b5c, 0x716656, 0x8e816e, 0x776a5d];
  function slab(x: number, y: number, z: number, r: number, a: number, k: number, tone: number) {
    const sn = Math.sin(a),
      cs = Math.cos(a),
      warp = rng() * 9,
      tilt = (rng() - 0.5) * 0.24;
    const base = layer.points.length / 3;
    c.set(tone).multiplyScalar(0.69 + rng() * 0.642);
    for (const i of index) layer.indexes.push(base + i);
    for (const { x: u, y: v, z: w } of vertices) {
      const crag =
        0.915 + 0.14 * Math.sin(6.6 * u + 2.7 * w + warp) + 0.111 * Math.sin(9.7 * w + v * 16.23);
      const m = Math.sign(u) * Math.abs(u) ** 0.745 * r * crag + r * tilt * v,
        l = Math.sign(w) * Math.abs(w) ** 0.83 * r * crag * 0.729;
      const xx = x + m * cs + l * sn,
        zz = z - m * sn + l * cs;
      const yy = y + k * (Math.sign(v) * Math.abs(v) ** 0.583 * crag) + tilt * m;
      const tint =
        (0.594 + smooth(-0.23, 1, v) * 0.71) * (0.961 + 0.06 * Math.sin((yy + 0.073 * xx) * 18));
      const moss = 0.83 * smooth(0.42, 0.91, v) * smooth(0.39, 0.694, noise(xx * 0.56, zz * 0.56));
      layer.points.push(xx, yy, zz);
      layer.tints.push(
        (c.r * (1 - moss) + moss * 0.157) * tint,
        (c.g * (1 - moss) + moss * 0.152) * tint,
        (c.b * (1 - moss) + moss * 0.053) * tint,
      );
      layer.uv.push((xx - 0.635 * zz) / 4.482, (yy + 0.315 * zz) / 3.711);
    }
  }
  for (let i = 0; i < 4700; i++) {
    const x = rng() * 143 - 71.5,
      z = rng() * 60 - 30;
    if (path(x, z) < 2.16 || distanceToTrack(x, z) < 3.27 || flatSite(x, z) || bank(x, z) < 0.438)
      continue;
    const y = height(x, z);
    if (y < 0.362) continue;
    const dx = height(x + 0.5, z) - height(x - 0.5, z),
      dz = height(x, z + 0.5) - height(x, z - 0.5);
    const slope = Math.hypot(dx, dz);
    const cover = noise(x * 0.164, z * 0.164) + rng() * 0.59;
    if (slope < 0.773 || cover < 1.024 - clamp(slope * 0.154)) continue;
    const r = (0.57 + rng() * 1.474) * clamp(slope * 0.79, 0.5, 1.254);
    const a = -Math.atan2(-dx, dz),
      tone = tints[Math.floor(rng() * tints.length)];
    for (let j = 0; j < 3; j++) {
      slab(
        x + rng() * 0.212,
        y + r * (j * 0.38 - 0.556),
        z + rng() * 0.242,
        r * (0.83 + rng() * 0.251 - 0.1 * j),
        a + rng() * 0.218,
        r * (0.231 + rng() * 0.321),
        tone,
      );
    }
  }
  // Scree at the transition from an embankment to the grassy verge.
  for (let i = 0; i < 800; i++) {
    const x = rng() * 150 - 75,
      z = rng() * 63 - 31.5,
      y = height(x, z);
    if (y < 0.44 || flatSite(x, z) || path(x, z) < 2 || distanceToTrack(x, z) < 2.5) continue;
    const r = 0.14 + rng() * 0.389;
    slab(x, y, z, r, TAU * rng(), r * 0.84, tints[i % tints.length]);
  }
  const diffuse = granules(791);
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    map: diffuse,
    bumpMap: diffuse,
    bumpScale: 0.131,
    roughness: 0.946,
  });
  const cliff = new T.Mesh(layer.data(), mat);
  cliff.castShadow = cliff.receiveShadow = true;
  cliff.name = 'Slate outcrops';
  scene.add(cliff);
}

import * as T from 'three';
import { Surface, random, clamp, smooth, TAU } from '../render/kit.ts';
import { noise, path, riverY, channel } from './fields.ts';
import { cell, builtUp, railwayDistance, type Ground } from './habitat.ts';

// Break up exposed slopes with split seams, leaning shoulders and scree.
// Project the same weathering across all their surfaces in world space.
export function outcrops(scene: T.Scene, ground: Ground, material: T.Material) {
  const rn = random(2476);
  const rock = new T.IcosahedronGeometry(1, 1);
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

  const layers = new Map<number, Surface>();
  const chisel = (v: number) => Math.sign(v) * Math.abs(v) ** 0.59;
  // Common shape and top-facing weights are the same for every stone.
  const shape = vertices.map(({ x, y, z }) => ({
    phase: 5.3 * x + 3.1 * z,
    y,
    u: chisel(x),
    v: chisel(y),
    w: chisel(z),
    top: smooth(0.08, 0.99, y),
    shade: 0.395 + 0.891 * smooth(-0.86, 0.8, y),
  }));
  function slab(x: number, y: number, z: number, r: number, h: number, angle: number, tilt: number) {
    if (r > 0.35 && ground.roots.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < (r * 1.25 + 0.13) ** 2))
      return;
    if (railwayDistance(x, z) < 1.86 + 1.24 * r || builtUp(x, z, r * 0.73)) return;
    const key = cell(x, z, 27);
    if (!layers.has(key)) layers.set(key, new Surface());
    const layer = layers.get(key)!;
    const sn = Math.sin(angle),
      cs = Math.cos(angle),
      stretch = 0.46 + rn() * 0.39;
    const base = layer.points.length / 3,
      warp = rn() * 31,
      lum = 0.79 + rn() * 0.38;
    for (const i of index) layer.indexes.push(base + i);
    for (const p of shape) {
      const size = 0.91 + 0.173 * Math.sin(p.phase + warp + 3 * p.y) + rn() * 0.189;
      const along = r * (p.u * size + p.y * tilt),
        across = r * stretch * p.w * size;
      const xx = x + along * cs + across * sn,
        zz = z - along * sn + across * cs;
      const yy = y + h * p.v * size + along * tilt;
      const moss = p.top * smooth(0.25, 0.67, noise(xx * 0.97, zz * 0.97));
      const shade = p.shade * lum;
      layer.points.push(xx, yy, zz);
      layer.uv.push(1.09 - 0.49 * moss, shade);
      layer.tints.push(0.105, 0.129, 0.026);
    }
    ground.stamp(x, z, r * 1.52, 0.46);
  }
  for (let i = 0; i < 3450; i++) {
    const x = rn() * 150 - 75,
      z = rn() * 84 - 42;
    const site = ground.at(x, z);
    if (
      site.rock < 0.26 + rn() * 0.43 ||
      site.y < riverY + 0.15 ||
      railwayDistance(x, z) < 3.22 ||
      builtUp(x, z, 1) ||
      path(x, z) < 1.9
    )
      continue;
    const r = (0.48 + rn() ** 1.64 * 1.81) * (0.65 + 0.48 * site.rock);
    const a = Math.atan2(site.dx, site.dz),
      tilt = -0.17 + rn() * 0.47;
    slab(x, site.y - r * 0.145, z, r, r * (0.25 + rn() * 0.57), a, tilt);
    if (r > 0.88)
      for (let j = 0; j < 3; j++) {
        const side = (j - 1) * r * (0.56 + rn() * 0.52);
        const u = x + side * Math.cos(a) - 0.27 * r * Math.sin(a),
          v = z - side * Math.sin(a) - 0.27 * r * Math.cos(a);
        const s = r * (0.23 + rn() * 0.42);
        slab(u, ground.at(u, v).y - s * 0.16, v, s, s * (0.31 + 0.46 * rn()), a + rn() * 0.27, tilt);
      }
  }
  // Small loose stones occur in families where the bed gives way to weeds.
  for (let i = 0; i < 1950; i++) {
    const x = rn() * 157 - 78.5,
      z = rn() * 89 - 44.5;
    const site = ground.at(x, z),
      d = railwayDistance(x, z);
    if (site.y < riverY - 0.09 || d < 2.19 || path(x, z) < 1.64 || builtUp(x, z, 0.38)) continue;
    const region = noise(x * 0.39, z * 0.39) * 0.8 + site.rock * 0.25 + smooth(4, 2, d) * 0.33;
    if (region < 0.56 + rn() * 0.34) continue;
    const r = (0.074 + 0.3 * rn() ** 2) * clamp(0.65 + site.rock, 0.7, 1.3);
    const a = rn() * TAU;
    for (let j = 0; j < 3; j++) {
      const u = x + r * j * Math.sin(a + j),
        v = z + r * j * Math.cos(a + j),
        s = r / (1 + 0.88 * j);
      slab(u, ground.at(u, v).y, v, s, s * (0.46 + 0.53 * rn()), rn() * TAU, rn() * 0.38);
    }
  }
  // Weather the pebbles on both banks with the same material as the cutting.
  for (let i = 0; i < 1150; i++) {
    const z = rn() * 91 - 45.5,
      x = channel(z) + (rn() - 0.5) * 14,
      y = ground.at(x, z).y;
    if (y < riverY - 1 || Math.abs(Math.abs(z) - 33) < 2.57) continue;
    const r = 0.089 + 0.58 * rn() ** 2;
    slab(x, y - r * 0.19, z, r, r * (0.39 + 0.52 * rn()), rn() * TAU, rn() * 0.38);
  }
  // A few half-buried stones break up the bare earth below the trees.
  for (const root of ground.roots) {
    const base = ground.at(root.x, root.z);
    const slope = Math.hypot(base.dx, base.dz);
    if (slope < 0.24) continue;
    const a = Math.atan2(base.dx, base.dz);
    const across = rn() * 1.7 - 0.85;
    for (let i = 0; i < 4; i++) {
      const side = across + (rn() - 0.5) * 1.41,
        d = 0.74 + rn() * 0.92;
      const x = root.x + side * Math.cos(a) - d * Math.sin(a),
        z = root.z - side * Math.sin(a) - d * Math.cos(a);
      const site = ground.at(x, z),
        r = 0.13 + 0.63 * rn() ** 2;
      if (site.y > riverY && path(x, z) > 1.68)
        slab(x, site.y - r * 0.31, z, r, r * (0.42 + 0.26 * rn()), a, rn() * 0.33);
    }
  }
  for (const layer of layers.values()) {
    const cliff = new T.Mesh(layer.data(), material);
    cliff.castShadow = cliff.receiveShadow = true;
    cliff.name = 'Slate outcrops';
    scene.add(cliff);
  }
}

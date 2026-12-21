import * as T from 'three';
import { Batch, Surface, TAU, matte, type V } from '../render/kit.ts';

// Tailored cross-sections, in metres. The centre can follow a bent sleeve.
// Keep the two sides of the texture seam coincident, including their normals.
export type Section = [height: number, halfWidth: number, halfDepth: number, x?: number, z?: number];
type Shape = (p: T.Vector3, angle: number, row: number) => void;

export function loft(
  b: Batch,
  color: number,
  rows: Section[],
  sides = 16,
  material: T.Material = matte,
  shape?: Shape,
  bendThrough = -1,
) {
  const skin = new Surface(),
    stride = sides + 1;
  const centres = rows.map(([y, , , x = 0, z = 0]) => new T.Vector3(x, y, z));
  const n = rows.length - 1,
    axis = new T.Vector3(),
    right = new T.Vector3(1, 0, 0),
    front = new T.Vector3(0, 0, 1);
  const point = new T.Vector3();
  rows.forEach(([, rx, rz], i) => {
    if (i <= bendThrough) {
      axis.subVectors(centres[Math.min(n, i + 1)], centres[Math.max(0, i - 1)]).normalize();
      right.set(1, 0, 0).addScaledVector(axis, -axis.x).normalize();
      front.crossVectors(right, axis);
    } else if (i === bendThrough + 1) {
      right.set(1, 0, 0);
      front.set(0, 0, 1);
    }
    for (let j = 0; j <= sides; j++) {
      const a = TAU * (j / sides - 0.5);
      point
        .copy(centres[i])
        .addScaledVector(right, rx * Math.sin(a))
        .addScaledVector(front, rz * Math.cos(a));
      shape?.(point, a, i);
      skin.points.push(point.x, point.y, point.z);
      skin.uv.push(j / sides, (rows[i][0] - rows[0][0]) / (rows[n][0] - rows[0][0] || 1));
      const k = i * stride + j;
      if (j < sides && i < n) skin.indexes.push(k, k + 1, k + stride, k + stride, k + 1, k + stride + 1);
    }
  });
  const g = skin.data(),
    norm = g.getAttribute('normal');
  for (let i = 0; i <= n; i++) {
    const start = stride * i,
      end = start + sides;
    point.fromBufferAttribute(norm, start).add(axis.fromBufferAttribute(norm, end)).normalize();
    norm.setXYZ(start, point.x, point.y, point.z);
    norm.setXYZ(end, point.x, point.y, point.z);
  }
  b.add(g, color, [0, 0, 0], [1, 1, 1], material);
  return skin;
}

export function facing(b: Batch, color: number, panel: Pick<Surface, 'points' | 'indexes'>) {
  const cloth = new Surface();
  cloth.points = panel.points;
  cloth.indexes = panel.indexes;
  b.add(cloth.data(), color, [0, 0, 0]);
}

// Fold the edges of a pocket back into the jacket. The sides
// have their own normals, so the pressed edge stays sharp in profile.
export function patch(b: Batch, color: number, points: V[], material: T.Material = matte) {
  const s = new Surface();
  let area = 0;
  for (const [i, p] of points.entries()) {
    const q = points[(i + 1) % points.length];
    area += p[0] * q[1] - p[1] * q[0];
    s.points.push(...p);
  }
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[0],
      [u, v] = points[i],
      [r, t] = points[i + 1];
    if ((u - x) * (t - y) > (v - y) * (r - x)) s.indexes.push(0, i, i + 1);
    else s.indexes.push(0, i + 1, i);
  }
  for (const [i, p] of points.entries()) {
    const q = points[(i + 1) % points.length];
    const [a, d] = area > 0 ? [p, q] : [q, p];
    const k = s.points.length / 3;
    for (const [x, y, z] of [a, d]) s.points.push(x, y, z, 0.86 * x, y, z - 0.038);
    s.indexes.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  }
  b.add(s.data(), color, [0, 0, 0], [1, 1, 1], material);
}

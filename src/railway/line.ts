import { stock, pilot, type Car } from './catalog.ts';
export { stock, pilot, drivingAxles, type Car } from './catalog.ts';

/** Distances are full-sized metres, times in seconds. X and Z span the board. */
export const scale = 87;
// Gauge is the distance between the inner faces of the rail heads.
export const gauge = 0.0165 * scale;
export const railHeadWidth = 0.112;
export const railSpacing = gauge + railHeadWidth;
export const halfStraight = 39;
export const radius = 33;
export const board = { x: 80, z: 46 };
export const railTop = 0.6;
const straight = 2 * halfStraight;
const turn = Math.PI * radius;
export const length = 2 * (straight + turn);

export type Point = { x: number; z: number };
export type Frame = Point & { dx: number; dz: number };
export const wrap = (s: number) => ((s % length) + length) % length;

// The front straight runs west. One formula covers each half of the line by point reflection.
export function track(s: number): Frame {
  let d = wrap(s);
  const sign = d >= length / 2 ? -1 : 1;
  if (sign < 0) d -= length / 2;
  if (d < straight) return { x: sign * (halfStraight - d), z: sign * radius, dx: -sign, dz: 0 };
  const theta = (d - straight) / radius;
  const c = Math.cos(theta) * sign,
    sn = Math.sin(theta) * sign;
  return { x: -halfStraight * sign - radius * sn, z: radius * c, dx: -c, dz: -sn };
}

export function offset(p: Frame, side: number): Point {
  return { x: p.x - p.dz * side, z: p.z + p.dx * side };
}

export function distanceToTrack(x: number, z: number) {
  return Math.abs(Math.hypot(Math.max(0, Math.abs(x) - halfStraight), z) - radius);
}

// A scenic goods siding. Smooth tangents at the turnout and the start of the straight.
export function siding(t: number): Frame {
  const u = Math.max(0, Math.min(1, t / 19));
  const slope = (6 * u * (1 - u) * 5.8) / 19;
  const dx = 1 / Math.hypot(1, slope);
  return { x: -14 + t, z: -radius + 5.8 * u * u * (3 - 2 * u), dx, dz: slope * dx };
}

// Solve for a rigid chassis spanning two points of the line, even across a tangent/arc join.
export function pose(s: number, wheelbase: number): Frame {
  let half = wheelbase / 2;
  for (let i = 0; i < 3; i++) {
    const a = track(s + half),
      b = track(s - half);
    half += (wheelbase - Math.hypot(a.x - b.x, a.z - b.z)) / 2;
  }
  const a = track(s + half),
    b = track(s - half);
  const span = Math.hypot(a.x - b.x, a.z - b.z);
  return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, dx: (a.x - b.x) / span, dz: (a.z - b.z) / span };
}

// Buffer-to-buffer distance along the track centreline. Recompute only on a formation change.
export const gap = 0.54;
export function offsets(cars: readonly Car[]) {
  let start = -cars[0].length / 2;
  return cars.map((car) => {
    const center = start + car.length / 2;
    start += car.length + gap;
    return center;
  });
}
export const carOffsets = offsets(stock);

// Each truck has its own rigid chord. Express both wheelsets in the body frame.
export function truckPose(s: number, frame: Frame, center: number, span: number) {
  const truck = pose(s + center, span);
  const x = truck.x - frame.x,
    z = truck.z - frame.z;
  return {
    x: x * frame.dx + z * frame.dz,
    z: z * frame.dx - x * frame.dz,
    yaw: -Math.atan2(
      truck.dz * frame.dx - truck.dx * frame.dz,
      truck.dx * frame.dx + truck.dz * frame.dz,
    ),
  };
}

export function consist(
  s: number,
  cars: readonly Car[] = stock,
  distances = cars === stock ? carOffsets : offsets(cars),
) {
  return cars.map((car, i) => {
    const axleCenter = 'axleCenter' in car ? car.axleCenter : 0;
    const p = pose(s - distances[i] + axleCenter, car.wheelbase);
    p.x -= p.dx * axleCenter;
    p.z -= p.dz * axleCenter;
    return p;
  });
}

// The leading axle swings under the cylinders. Find the point on the curved rail
// whose projection onto the locomotive's longitudinal axis is in the pilot slot.
export function pilotPose(s: number, frame: Frame) {
  let ahead = pilot.x;
  for (let i = 0; i < 3; i++) {
    const p = track(s + ahead);
    ahead += pilot.x - (p.x - frame.x) * frame.dx - (p.z - frame.z) * frame.dz;
  }
  const p = track(s + ahead);
  return {
    offset: (p.z - frame.z) * frame.dx - (p.x - frame.x) * frame.dz,
    yaw: Math.atan2(frame.dz * p.dx - frame.dx * p.dz, frame.dx * p.dx + frame.dz * p.dz),
  };
}

export const stationStart = 32;

export class Movement {
  distance = stationStart;
  speed = 20;
  paused = false;
  direction = 1;
  advance(seconds: number) {
    if (!this.paused) this.distance += (this.speed / 3.6) * this.direction * seconds;
  }
}

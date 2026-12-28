import { railTop } from '../catalog/info.ts';
import { stock, pilot, type Car } from './catalog.ts';
export { stock, pilot, drivingAxles, type Car } from './catalog.ts';
export { railTop };

/** Distances are full-sized metres, times in seconds. X and Z span the board. */
export const scale = 87;
// Gauge is the distance between the inner faces of the rail heads.
export const gauge = 0.0165 * scale;
export const railHeadWidth = 0.112;
export const railSpacing = gauge + railHeadWidth;
export const halfStraight = 39;
export const radius = 33;
export const board = { x: 80, z: 46 };
const straight = 2 * halfStraight;
const turn = Math.PI * radius;
export const length = 2 * (straight + turn);

export type Point = { x: number; z: number };
export type Frame = Point & { dx: number; dz: number; y?: number; pitch?: number; line?: Path };
export type Path = (s: number) => Frame;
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
export function pose(s: number, wheelbase: number, path: Path = track): Frame {
  let half = wheelbase / 2;
  for (let i = 0; i < 3; i++) {
    const a = path(s + half),
      b = path(s - half);
    half += (wheelbase - Math.hypot(a.x - b.x, a.z - b.z, (a.y ?? 0) - (b.y ?? 0))) / 2;
  }
  const a = path(s + half),
    b = path(s - half);
  const span = Math.hypot(a.x - b.x, a.z - b.z);
  if (a.y !== undefined && b.y !== undefined) {
    const dir = span > 1e-8 ? { dx: (a.x - b.x) / span, dz: (a.z - b.z) / span } : a;
    return {
      x: (a.x + b.x) / 2,
      z: (a.z + b.z) / 2,
      y: (a.y + b.y) / 2,
      dx: dir.dx,
      dz: dir.dz,
      pitch: Math.atan2(a.y - b.y, span),
      line: path,
    };
  }
  return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, dx: (a.x - b.x) / span, dz: (a.z - b.z) / span };
}

// Buffer-to-buffer distance along the track centreline. Recompute only on a formation change.
export const gap = 0.54;
export function offsets(cars: readonly Car[]) {
  let end = 0;
  return cars.map((car, i) => {
    const center = i === 0 ? 0 : end + gap + car.length / 2;
    end = center + car.length / 2;
    return center;
  });
}
export const carOffsets = offsets(stock);

// Each truck has its own rigid chord. Express both wheelsets in the body frame.
export function truckPose(s: number, frame: Frame, center: number, span: number) {
  const truck = pose(s + center, span, frame.line);
  const x = truck.x - frame.x,
    z = truck.z - frame.z;
  return {
    x: x * frame.dx + z * frame.dz,
    z: z * frame.dx - x * frame.dz,
    y: (truck.y ?? railTop) - (frame.y ?? railTop) - center * Math.sin(frame.pitch ?? 0),
    pitch: (truck.pitch ?? 0) - (frame.pitch ?? 0),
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
  path: Path = track,
) {
  return cars.map((car, i) => {
    const axleCenter = 'axleCenter' in car ? car.axleCenter : 0;
    const p = pose(s - distances[i] + axleCenter, car.wheelbase, path);
    p.x -= p.dx * axleCenter;
    p.z -= p.dz * axleCenter;
    if (p.y !== undefined) p.y -= Math.sin(p.pitch ?? 0) * axleCenter;
    return p;
  });
}

// A vehicle that looks to the end of its train. Its wheels lie the other way round, and it sees the
// rails from the other side.
const mirrors = new Map<Car, Car>();
export function mirrored(car: Car): Car {
  if (!('axleCenter' in car) || !car.axleCenter) return car;
  let other = mirrors.get(car);
  if (!other) mirrors.set(car, (other = { ...car, axleCenter: -car.axleCenter } as unknown as Car));
  return other;
}
export const backwards = (path: Path): Path => (s) => facingBack(path(-s));
export const facingBack = ({ line: _, ...f }: Frame): Frame => ({
  ...f,
  dx: -f.dx,
  dz: -f.dz,
  ...(f.pitch === undefined ? {} : { pitch: -f.pitch }),
});

// The leading axle swings under the cylinders. Find the point on the curved rail
// whose projection onto the locomotive's longitudinal axis is in the pilot slot.
export function pilotPose(s: number, frame: Frame) {
  const sample = frame.line ?? track;
  let ahead = pilot.x;
  for (let i = 0; i < 3; i++) {
    const p = sample(s + ahead);
    ahead += pilot.x - (p.x - frame.x) * frame.dx - (p.z - frame.z) * frame.dz;
  }
  const p = sample(s + ahead);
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

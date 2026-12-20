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

export const drivingAxles = [-2.22, -0.49, 1.24] as const;
export const pilot = { x: 3.88, radius: 0.389 };
export const stock = [
  {
    id: '98 307',
    name: 'Locomotive',
    length: 10,
    wheelbase: drivingAxles[2] - drivingAxles[0],
    wheelRadius: 0.76,
  },
  { id: 'Oel', name: 'Tank wagon', length: 9.5, wheelbase: 5.2, wheelRadius: 0.49 },
  { id: 'Güter', name: 'Goods van', length: 9.5, wheelbase: 5.0, wheelRadius: 0.49 },
  { id: 'Personen', name: 'Coach', length: 12.0, wheelbase: 7.5, wheelRadius: 0.49 },
] as const;
export type Car = (typeof stock)[number];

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

// Distance behind the driving engine, measured along the track centreline.
export const carOffsets = stock.map((car, i) => {
  const preceding = stock.slice(0, i).reduce((sum, item) => sum + item.length + 0.54, 0);
  return preceding + (car.length - stock[0].length) / 2;
});

export function consist(s: number) {
  return stock.map((car, i) => {
    const axleCenter = car === stock[0] ? drivingAxles[1] : 0;
    const p = pose(s - carOffsets[i] + axleCenter, car.wheelbase);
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

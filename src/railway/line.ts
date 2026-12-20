/** Distances are full-sized metres, times in seconds. X and Z span the board. */
export const scale = 87;
export const gauge = 0.0165 * scale;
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
  const sign = d >= length/2 ? -1 : 1;
  if (sign < 0) d -= length/2;
  if (d < straight) return { x: sign*(halfStraight - d), z: sign*radius, dx: -sign, dz: 0 };
  const theta = (d - straight) / radius;
  const c = Math.cos(theta) * sign, sn = Math.sin(theta) * sign;
  return { x: -halfStraight*sign - radius*sn, z: radius*c, dx: -c, dz: -sn };
}

export function offset(p: Frame, side: number): Point {
  return { x:p.x - p.dz * side, z:p.z + p.dx * side };
}

export function distanceToTrack(x: number,z: number) {
  return Math.abs(Math.hypot(Math.max(0, Math.abs(x)-halfStraight), z)-radius);
}

// A scenic goods siding. Smooth tangents at the turnout and the start of the straight.
export function siding(t: number): Frame {
  const u = Math.max(0,Math.min(1,t/19));
  const slope = 6 * u*(1-u)*5.8/19;
  const dx = 1/Math.hypot(1,slope);
  return {x:-14+t,z:-radius+5.8*u*u*(3-2*u),dx,dz:slope*dx};
}

export const stock = [
  { id: 'Bergtal 07', length: 10, wheelbase: 3.32, wheelRadius: 0.76 },
  { id: 'Oel', length: 9.5, wheelbase: 5.2, wheelRadius: 0.49 },
  { id: 'Güter', length: 9.5, wheelbase: 5.0, wheelRadius: 0.49 },
  { id: 'Personen', length: 12.0, wheelbase: 7.5, wheelRadius: 0.49 },
] as const;
export type Car = (typeof stock)[number];

// Solve for a rigid chassis spanning two points of the line, even across a tangent/arc join.
export function pose(s: number, wheelbase: number): Frame {
  let half = wheelbase/2;
  for(let i=0;i<3;i++){
    const a=track(s+half), b=track(s-half);
    half += (wheelbase - Math.hypot(a.x-b.x,a.z-b.z))/2;
  }
  const a=track(s+half), b=track(s-half);
  const span = Math.hypot(a.x-b.x,a.z-b.z);
  return {x:(a.x+b.x)/2,z:(a.z+b.z)/2,dx:(a.x-b.x)/span,dz:(a.z-b.z)/span};
}

export function consist(s: number) {
  let cursor=s+stock[0].length/2;
  return stock.map(car=>{
    const p=pose(cursor-car.length/2,car.wheelbase);
    cursor-=car.length+0.54;
    return p;
  });
}

export class Movement {
  distance = 29;
  speed = 20;
  paused = false;
  direction = 1;
  advance(seconds: number) {
    if (!this.paused) this.distance+=this.speed/3.6 * this.direction * seconds;
  }
}

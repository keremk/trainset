// How parts of the scenery move. An author describes a motion in a few words, and the app
// works out where the part is at any moment. The box, the page and the tests share this file.
import { TAU, clamp, smooth } from '../math.ts';

export const kinds = ['turn', 'swing', 'sway', 'bob', 'pose', 'wave', 'blink', 'step', 'travel'] as const;
export const joints = ['hip', 'knee', 'arm', 'body', 'wheel'] as const;
export const conditions = ['train', 'no train'] as const;
export const endings = ['round', 'back', 'again'] as const;
type V = [number, number, number];

export interface Travel {
  // Points at even distances: x, y, z, x, y, z …
  path: Float32Array;
  length: number;
  // Metres per second. Below 0 it goes the other way.
  speed: number;
  // Round and round, there and back, or from the start again
  ends: (typeof endings)[number];
  // Seconds of rest at the ends
  wait: number;
  // Slows down before the ends
  ease: boolean;
  // Turns to where it goes, tips with the slope and leans into curves
  face: boolean;
  tilt: boolean;
  lean: number;
  // How far along it starts, from 0 to 1
  start: number;
  // Never faster than the train beside it
  pace: boolean;
}
export interface Motion {
  does: (typeof kinds)[number];
  // The motion that carries this one along, or -1
  inside: number;
  at: V;
  axis: V;
  angle: number;
  by: V;
  // For one turn, one swing to and fro, or one change of pose
  seconds: number;
  start: number;
  when?: (typeof conditions)[number];
  // Metres at which it notices a train, and the spot from which it looks out
  reach: number;
  spot?: [number, number];
  joint?: (typeof joints)[number];
  side: number;
  // Metres covered in two steps
  stride: number;
  // Waves in one metre of cloth, times 2 pi
  ripple: number;
  travel?: Travel;
}
// The same, the way an author writes it. Everything but "does" can be left out.
export interface TravelWish {
  path: { points: readonly { x: number; z: number; y?: number }[]; closed?: boolean } | readonly (readonly number[])[];
  closed?: boolean;
  speed?: number;
  ends?: Travel['ends'];
  wait?: number;
  ease?: boolean;
  face?: boolean;
  tilt?: boolean;
  lean?: number;
  start?: number;
  // Metres to the right of the path, so that two directions don't meet
  right?: number;
  // "speed" is the most, and beside a slower train it goes as fast as the train
  pace?: 'train';
}
export interface MotionWish extends Partial<Omit<TravelWish, 'path'>> {
  does: Motion['does'];
  at?: readonly number[];
  axis?: 'x' | 'y' | 'z' | readonly number[];
  angle?: number;
  by?: readonly number[];
  // Away from the pole or the rail that holds a cloth
  along?: readonly number[];
  // Of one wave in the cloth, in metres
  wave?: number;
  seconds?: number;
  start?: number;
  when?: Motion['when'];
  reach?: number;
  spot?: readonly number[];
  joint?: Motion['joint'];
  side?: number;
  // Metres in two steps, where it is more than the legs reach: a gallop
  stride?: number;
  path?: TravelWish['path'];
  // Whether its shadow stays on the ground
  shadow?: boolean;
}

const real = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const said = (v: unknown) => (Array.isArray(v) ? '[' + v.join(', ') + ']' : String(v));
function three(v: unknown, name: string, does: string, otherwise: V): V {
  if (v === undefined) return otherwise;
  if (!Array.isArray(v) || v.length !== 3 || !v.every(real))
    throw Error(`In a "${does}" motion, ${name} is ${said(v)}. It needs three numbers: [x, y, z].`);
  return [v[0], v[1], v[2]];
}
const one = (v: unknown, name: string, does: string, otherwise: number) => {
  if (v === undefined) return otherwise;
  if (!real(v)) throw Error(`In a "${does}" motion, ${name} is ${said(v)}. It needs a number.`);
  return v;
};
function unit(v: V, name: string, does: string): V {
  const l = Math.hypot(...v);
  if (l < 1e-6) throw Error(`In a "${does}" motion, ${name} has no length.`);
  return [v[0] / l, v[1] / l, v[2] / l];
}
const spacing = 0.5;
// A route in scene metres. "height" gives the ground for points without a height of their own.
export function travel(wish: TravelWish, height: (x: number, z: number) => number = () => 0, does = 'travel'): Travel {
  const { path } = wish;
  if (!path) throw Error(`A "${does}" motion needs a path: kit.path([[x, z], …]), or a list of [x, y, z].`);
  const own = 'points' in path,
    raw = own ? path.points : path;
  if (!Array.isArray(raw) || raw.length < 2) throw Error(`The path of a "${does}" motion needs two points or more.`);
  const points = raw.map((p: { x: number; z: number; y?: number } | readonly number[]): V => {
    const [x, y, z] = Array.isArray(p)
      ? p.length === 2
        ? [p[0], undefined, p[1]]
        : [p[0], p[1], p[2]]
      : [(p as { x: number }).x, undefined, (p as { z: number }).z];
    if (!real(x) || !real(z) || (y !== undefined && !real(y)))
      throw Error(`The path of a "${does}" motion has a point that is not a number: ${said(p)}.`);
    return [x, y ?? height(x, z), z];
  });
  const closed = wish.closed ?? (own && !!path.closed);
  if (closed && Math.hypot(points[0][0] - points.at(-1)![0], points[0][2] - points.at(-1)![2]) > 0.02) points.push([...points[0]]);
  // Points at even distances make it quick to find the place after so many metres.
  const along = [0];
  for (let i = 1; i < points.length; i++)
    along.push(along[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1], points[i][2] - points[i - 1][2]));
  const length = along.at(-1)!;
  if (length < 0.05) throw Error(`The path of a "${does}" motion is too short.`);
  const n = Math.min(4000, Math.max(2, Math.ceil(length / spacing))),
    even = new Float32Array((n + 1) * 3);
  for (let i = 0, k = 1; i <= n; i++) {
    const s = (length * i) / n;
    while (k < along.length - 1 && along[k] < s) k++;
    const u = clamp((s - along[k - 1]) / Math.max(1e-9, along[k] - along[k - 1]), 0, 1);
    for (let j = 0; j < 3; j++) even[i * 3 + j] = points[k - 1][j] + (points[k][j] - points[k - 1][j]) * u;
    // The ground between two points of a list can rise and fall.
    if (!Array.isArray(raw[0]) || (raw[0] as number[]).length === 2) even[i * 3 + 1] = height(even[i * 3], even[i * 3 + 2]);
  }
  const right = one(wish.right, 'right', does, 0);
  if (right) {
    const middle = even.slice();
    for (let i = 0; i <= n; i++) {
      const a = (closed && i === 0 ? n - 1 : Math.max(0, i - 1)) * 3,
        b = (closed && i === n ? 1 : Math.min(n, i + 1)) * 3,
        dx = middle[b] - middle[a],
        dz = middle[b + 2] - middle[a + 2],
        l = Math.hypot(dx, dz) || 1;
      even[i * 3] -= (dz / l) * right;
      even[i * 3 + 2] += (dx / l) * right;
      if (own || (raw[0] as number[]).length === 2) even[i * 3 + 1] = height(even[i * 3], even[i * 3 + 2]);
    }
  }
  const speed = one(wish.speed, 'speed', does, 1.2);
  if (!speed) throw Error(`In a "${does}" motion, speed is 0. Give metres per second.`);
  const ends = wish.ends ?? (closed ? 'round' : 'back');
  if (!endings.includes(ends)) throw Error(`In a "${does}" motion, ends is one of: ${endings.join(', ')}.`);
  const face = wish.face ?? true;
  return {
    path: even,
    length,
    speed: clamp(speed, -40, 40),
    ends,
    wait: clamp(one(wish.wait, 'wait', does, ends === 'back' && face ? 1.4 : 0), 0, 600),
    ease: !!wish.ease,
    face,
    tilt: !!wish.tilt,
    lean: clamp(one(wish.lean, 'lean', does, 0), -3, 3),
    start: one(wish.start, 'start', does, 0),
    pace: wish.pace === 'train',
  };
}
const axes: Record<string, V> = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
const usual: Record<Motion['does'], { angle: number; seconds: number; axis: V }> = {
  turn: { angle: 0, seconds: 6, axis: [0, 0, 1] },
  swing: { angle: 0.35, seconds: 2, axis: [1, 0, 0] },
  sway: { angle: 0.05, seconds: 4, axis: [0, 0, 1] },
  bob: { angle: 0, seconds: 3, axis: [0, 1, 0] },
  pose: { angle: 0, seconds: 2, axis: [1, 0, 0] },
  wave: { angle: 0.32, seconds: 1.5, axis: [0, 0, 1] },
  blink: { angle: 0, seconds: 1, axis: [0, 1, 0] },
  step: { angle: 0.44, seconds: 1, axis: [1, 0, 0] },
  travel: { angle: 0, seconds: 1, axis: [0, 1, 0] },
};
// Check what the author wrote, right where it was written, and fill in the rest.
export function motion(wish: MotionWish, inside = -1, height?: (x: number, z: number) => number): Motion {
  const { does } = wish ?? {},
    trunk = does === 'step' && wish.joint === 'body';
  if (!kinds.includes(does)) throw Error(`A motion's "does" is ${said(does)}. Use one of: ${kinds.join(', ')}.`);
  const like = usual[does];
  if (wish.when !== undefined && !conditions.includes(wish.when))
    throw Error(`In a "${does}" motion, when is ${said(wish.when)}. Use one of: ${conditions.join(', ')}.`);
  if (does === 'step' && !joints.includes(wish.joint!))
    throw Error(`A "step" motion needs a joint: ${joints.join(', ')}.`);
  if (does === 'pose' && !wish.angle && !wish.by) throw Error('A "pose" motion needs an angle, or "by" for a shift.');
  if (does === 'pose' && !wish.when) throw Error('A "pose" motion needs when: "train" or "no train".');
  const seconds = one(wish.seconds, 'seconds', does, like.seconds);
  if (Math.abs(seconds) < 0.05) throw Error(`In a "${does}" motion, seconds is ${seconds}. It is the time for one turn or swing.`);
  const axis =
    typeof wish.axis === 'string'
      ? (axes[wish.axis] ?? three(wish.axis, 'axis', does, like.axis))
      : unit(three(wish.axis, 'axis', does, like.axis), 'axis', does);
  const spot = wish.spot;
  if (spot !== undefined && (!Array.isArray(spot) || spot.length !== 2 || !spot.every(real)))
    throw Error(`In a "${does}" motion, spot is ${said(spot)}. It needs two numbers: [x, z].`);
  return {
    does,
    inside,
    at: three(wish.at, 'at', does, [0, 0, 0]),
    axis: [...axis],
    angle: clamp(one(wish.angle, 'angle', does, trunk ? 0 : like.angle), -TAU, TAU),
    by: three(wish.by, 'by', does, does === 'bob' ? [0, 0.06, 0] : trunk ? [0, 0.03, 0] : [0, 0, 0]),
    seconds: Math.sign(seconds) * clamp(Math.abs(seconds), 0.05, 3600),
    start: one(wish.start, 'start', does, 0),
    ...(wish.when ? { when: wish.when } : {}),
    reach: clamp(one(wish.reach, 'reach', does, 34), 2, 400),
    ...(spot ? { spot: [spot[0], spot[1]] as [number, number] } : {}),
    ...(does === 'step' ? { joint: wish.joint } : {}),
    side: wish.side === undefined || wish.side >= 0 ? 1 : -1,
    // A wheel turns once in its circumference, and its hub is as high as its radius.
    stride: does === 'step' ? clamp(one(wish.stride, 'stride', does, wish.joint === 'wheel' ? TAU * Math.max(0.03, Math.abs(+(wish.at?.[1] ?? 0) || 0)) : 0), 0, 20) : 0,
    ripple: TAU / clamp(one(wish.wave, 'wave', does, 1.3), 0.1, 50),
    ...(does === 'travel' ? { travel: travel(wish as TravelWish, height, does) } : {}),
  };
}
// Feet don't slide: the length of a step follows from the height of the hips and their swing.
// In a crowd, everyone has a step of their own.
export function stride(motions: Motion[]) {
  const steps = new Map<number, number>(),
    walker = (i: number) => {
      while (motions[i].inside >= 0 && motions[i].does !== 'travel') i = motions[i].inside;
      return motions[i].does === 'travel' ? i : -1;
    };
  motions.forEach((m, i) => {
    if (m.joint === 'hip' && !steps.has(walker(i)))
      steps.set(walker(i), m.stride || clamp(4 * Math.sin(Math.min(1.2, Math.abs(m.angle))) * Math.max(0.1, m.at[1]), 0.2, 12));
  });
  motions.forEach((m, i) => {
    if (m.does === 'step' && m.joint !== 'wheel') m.stride = steps.get(walker(i)) ?? (m.stride || 1.4);
  });
}

export interface Step {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
  // 0 where something vanishes between the end and a new start
  size: number;
  // Metres that its wheels have turned, and how much its legs swing: 0 at rest
  walked: number;
  pace: number;
}
export const nowhere: Step = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, size: 1, walked: 0, pace: 0 };
const point = (t: Travel, s: number, k: number) => {
  const n = t.path.length / 3 - 1,
    u = clamp((s / t.length) * n, 0, n),
    i = Math.min(n - 1, Math.floor(u));
  return t.path[i * 3 + k] + (t.path[(i + 1) * 3 + k] - t.path[i * 3 + k]) * (u - i);
};
const wrapped = (v: number, by: number) => ((v % by) + by) % by;
const between = (a: number, b: number, t: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
// Metres on the way, without the rests. A new round may start from 0 again.
function rolled(t: Travel, metres: number) {
  if (t.ends === 'round') return metres;
  const rest = t.wait * Math.abs(t.speed);
  if (t.ends === 'again') return Math.min(wrapped(metres, t.length + rest), t.length);
  const u = wrapped(metres, 2 * (t.length + rest)),
    home = u > t.length + rest,
    gone = Math.min(home ? u - t.length - rest : u, t.length);
  return (home ? t.length : 0) + (t.ease ? t.length * (0.5 - 0.5 * Math.cos((Math.PI * gone) / t.length)) : gone);
}
// Where something is that has travelled this many metres, with its rests counted as metres too
export function along(t: Travel, metres: number, out: Step): Step {
  const { length, ends, face } = t,
    rest = t.wait * Math.abs(t.speed);
  let s: number,
    way = 1,
    size = 1,
    pace = 1,
    turned = 0;
  if (ends === 'round') {
    way = Math.sign(t.speed);
    s = wrapped(metres * way, length);
  } else if (ends === 'again') {
    const u = wrapped(metres, length + rest);
    s = t.speed < 0 ? length - Math.min(u, length) : Math.min(u, length);
    way = Math.sign(t.speed);
    const edge = Math.min(1.5, length * 0.1);
    size = smooth(0, edge, u) * smooth(0, edge, length - u);
  } else {
    const u = wrapped(metres, 2 * (length + rest)),
      home = u > length + rest,
      leg = home ? u - length - rest : u,
      gone = Math.min(leg, length);
    s = home ? length - gone : gone;
    way = home ? -1 : 1;
    // The steps get smaller before it stops.
    pace = clamp(Math.min(gone, length - gone) / Math.min(0.5, length / 4) + 0.12, 0, 1);
    if (leg > length) {
      pace = 0;
      // Turn round while it rests
      if (face) turned = smooth(0.1, 0.9, (leg - length) / Math.max(1e-6, rest));
    }
    if (t.ease) s = length * (0.5 - 0.5 * Math.cos((Math.PI * s) / length));
  }
  out.x = point(t, s, 0);
  out.y = point(t, s, 1);
  out.z = point(t, s, 2);
  out.size = size;
  out.walked = rolled(t, metres);
  out.pace = pace;
  out.yaw = out.pitch = out.roll = 0;
  if (!face) return out;
  // Look a little ahead and back, so that it turns gently at a bend.
  const loop = ends === 'round',
    look = Math.min(0.7, length / 4);
  const heading = (at: number) => {
    const a = loop ? wrapped(at - look, length) : Math.max(0, at - look),
      b = loop ? wrapped(at + look, length) : Math.min(length, at + look);
    return Math.atan2((point(t, b, 0) - point(t, a, 0)) * way, (point(t, b, 2) - point(t, a, 2)) * way);
  };
  out.yaw = heading(s) + turned * Math.PI;
  if (t.tilt) {
    const a = loop ? wrapped(s - look, length) : Math.max(0, s - look),
      b = loop ? wrapped(s + look, length) : Math.min(length, s + look);
    out.pitch = -Math.atan2((point(t, b, 1) - point(t, a, 1)) * way, 2 * look) * (1 - turned);
  }
  if (t.lean) {
    const bend = between(0, heading(loop ? wrapped(s + 0.8, length) : Math.min(length, s + 0.8)) - heading(loop ? wrapped(s - 0.8, length) : Math.max(0, s - 0.8)), 1) / 1.6;
    out.roll = -Math.atan((t.speed * t.speed * bend * way) / 9.8) * t.lean;
  }
  return out;
}

// The state of one thing with moving parts
export interface Body {
  motions: readonly Motion[];
  // Turns or metres so far, and how strongly each one moves now
  phase: Float64Array;
  strength: Float32Array;
  // For the legs of what travels: metres of steps, and how far the legs swing
  walked: Float64Array;
  swing: Float32Array;
  // From 1 to 0 while it turns round on its way, because another train comes
  about: Float32Array;
  // Whether a train is near, and how far away the nearest was a moment ago
  near: Uint8Array;
  last: Float32Array;
  // Where the parts are: three rows of a matrix, and the wave of a cloth
  out: Float32Array;
}
export const rows = 16;
// "luck" is 0 to 1 and keeps copies out of step.
export function body(motions: readonly Motion[], luck = 0, out = new Float32Array(motions.length * rows)): Body {
  const n = motions.length,
    b: Body = { motions, phase: new Float64Array(n), strength: new Float32Array(n), walked: new Float64Array(n), swing: new Float32Array(n).fill(1), about: new Float32Array(n), near: new Uint8Array(n), last: new Float32Array(n).fill(1e9), out };
  motions.forEach((m, i) => {
    b.phase[i] = m.travel ? (m.travel.start + luck) * m.travel.length : m.start + (m.does === 'step' || m.does === 'blink' ? 0 : luck);
    b.walked[i] = m.travel ? b.phase[i] : 0;
    b.strength[i] = m.when === 'train' ? 0 : 1;
  });
  return b;
}
export interface Around {
  // Seconds since the last time
  dt: number;
  // Jump to where things will be, for a single picture
  settle?: boolean;
  // Nothing moves: everything stands as it was drawn
  rest?: boolean;
  // "speed" in metres per second
  trains: readonly { x: number; z: number; speed?: number }[];
  // Something else moves the whole body: a figure that walks
  walked?: number;
  pace?: number;
  // From the body to the scene
  world?: ArrayLike<number>;
}
export function nearest(trains: Around['trains'], x: number, z: number) {
  let best = 1e18,
    car: Around['trains'][number] | undefined;
  for (const t of trains) {
    const d = (t.x - x) ** 2 + (t.z - z) ** 2;
    if (d < best) [best, car] = [d, t];
  }
  return { far: Math.sqrt(best), car };
}
// Someone who runs beside a train strolls home when it has gone.
const stroll = 1.6;
const homeward = (t: Travel, metres: number) => t.ends === 'back' && wrapped(metres, 2 * (t.length + t.wait * Math.abs(t.speed))) > t.length;
// How far back it has to turn on its way home to set out again from the same place
function again(t: Travel, metres: number) {
  const rest = t.wait * Math.abs(t.speed),
    u = wrapped(metres, 2 * (t.length + rest)),
    s = 2 * t.length + rest - u;
  return s > 0 && s < t.length * 0.8 ? u - s : 0;
}
// Coming closer counts from "reach". Once the last car is past, it soon stops counting.
export function notices(was: boolean, distance: number, last: number, reach: number, settle = false) {
  if (settle) return distance < reach * 0.8;
  const leaving = distance > last + 1e-4;
  if (was) return distance < Math.max(8, reach * 0.35) || (distance < reach * 1.1 && !leaving);
  return distance < reach && !leaving;
}

const place: Step = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, size: 1, walked: 0, pace: 0 };
const own = new Float64Array(12);
function spin([x, y, z]: V, a: number, [px, py, pz]: V) {
  const c = Math.cos(a),
    s = Math.sin(a),
    t = 1 - c;
  own[0] = t * x * x + c;
  own[1] = t * x * y - s * z;
  own[2] = t * x * z + s * y;
  own[4] = t * x * y + s * z;
  own[5] = t * y * y + c;
  own[6] = t * y * z - s * x;
  own[8] = t * x * z - s * y;
  own[9] = t * y * z + s * x;
  own[10] = t * z * z + c;
  own[3] = px - own[0] * px - own[1] * py - own[2] * pz;
  own[7] = py - own[4] * px - own[5] * py - own[6] * pz;
  own[11] = pz - own[8] * px - own[9] * py - own[10] * pz;
}
function still() {
  own.fill(0);
  own[0] = own[5] = own[10] = 1;
}
// Heading first, then the slope, then the lean
export function stand(step: Step, m: { [i: number]: number }) {
  const cy = Math.cos(step.yaw),
    sy = Math.sin(step.yaw),
    cx = Math.cos(step.pitch),
    sx = Math.sin(step.pitch),
    cz = Math.cos(step.roll),
    sz = Math.sin(step.roll),
    k = step.size;
  m[0] = (cy * cz + sy * sx * sz) * k;
  m[1] = (-cy * sz + sy * sx * cz) * k;
  m[2] = sy * cx * k;
  m[3] = step.x;
  m[4] = cx * sz * k;
  m[5] = cx * cz * k;
  m[6] = -sx * k;
  m[7] = step.y;
  m[8] = (-sy * cz + cy * sx * sz) * k;
  m[9] = (sy * sz + cy * sx * cz) * k;
  m[10] = cy * cx * k;
  m[11] = step.z;
}
// Put every part of a body where it belongs after "dt" seconds.
export function advance(b: Body, around: Around) {
  const { motions, phase, strength, out } = b,
    { dt, settle, rest, trains, world: w } = around;
  for (let i = 0; i < motions.length; i++) {
    const m = motions[i],
      o = i * rows;
    let beside: Around['trains'][number] | undefined;
    if (m.when && !rest) {
      let [x, z] = m.spot ?? [m.at[0], m.at[2]];
      if (!m.spot) {
        // Something that travels looks out from where it is.
        for (let k = i; k >= 0; k = motions[k].inside)
          if (motions[k].travel) {
            [x, z] = [out[k * rows + 3], out[k * rows + 11]];
            break;
          }
      }
      if (w) [x, z] = [w[0] * x + w[4] * m.at[1] + w[8] * z + w[12], w[2] * x + w[6] * m.at[1] + w[10] * z + w[14]];
      const { far, car } = nearest(trains, x, z);
      beside = car;
      const was = b.near[i];
      b.near[i] = +notices(!!b.near[i], far, b.last[i], m.reach, settle);
      b.last[i] = far;
      if (m.travel && m.when === 'train' && !settle && !was && b.near[i] && homeward(m.travel, phase[i])) {
        const back = again(m.travel, phase[i]);
        phase[i] -= back;
        if (back) [strength[i], b.about[i]] = [0, 1];
      }
      const aim = +(!!b.near[i] === (m.when === 'train')),
        rate = settle ? 1 : dt / (m.does === 'pose' ? Math.abs(m.seconds) : 0.9);
      strength[i] += clamp(aim - strength[i], -rate, rate);
    }
    const power = rest ? 0 : strength[i];
    if (m.travel && !rest) {
      const { speed, pace } = m.travel,
        full = Math.abs(speed),
        // Who has set out comes home, also when the train is gone.
        under = !!m.when && m.travel.ends === 'back' && wrapped(phase[i], 2 * (m.travel.length + m.travel.wait * full)) > 0.5,
        calm = under ? Math.min(full, Math.max(stroll, full * 0.35)) : 0,
        v = under && homeward(m.travel, phase[i]) ? calm : Math.max(calm, power * (pace && beside?.speed !== undefined ? Math.min(full, Math.max(stroll, Math.abs(beside.speed))) : full)),
        share = v / full;
      const before = rolled(m.travel, phase[i]);
      phase[i] += dt * v;
      // Slower means shorter steps, and fewer.
      b.walked[i] += share > 0.01 ? clamp(rolled(m.travel, phase[i]) - before, 0, dt * v * 2) * share ** -0.6 : 0;
      b.swing[i] = share ** 0.6;
    } else if (!rest && m.does !== 'pose' && m.does !== 'step') phase[i] += (dt / m.seconds) * (m.does === 'turn' ? power : 1);
    const p = phase[i],
      turn = TAU * p;
    out[o + 12] = out[o + 13] = out[o + 14] = out[o + 15] = 0;
    switch (m.does) {
      case 'turn':
        spin(m.axis, rest ? 0 : turn, m.at);
        break;
      case 'swing':
        spin(m.axis, m.angle * Math.sin(turn) * power, m.at);
        break;
      case 'sway':
        spin(m.axis, m.angle * (0.62 * Math.sin(turn) + 0.38 * Math.sin(turn * 1.618 + 1.3)) * power, m.at);
        break;
      case 'bob': {
        const s = Math.sin(turn) * power;
        still();
        own[3] = m.by[0] * s;
        own[7] = m.by[1] * s;
        own[11] = m.by[2] * s;
        break;
      }
      case 'pose': {
        const s = smooth(0, 1, power);
        spin(m.axis, m.angle * s, m.at);
        own[3] += m.by[0] * s;
        own[7] += m.by[1] * s;
        own[11] += m.by[2] * s;
        break;
      }
      case 'wave': {
        still();
        const reach = (m.angle / m.ripple) * power;
        for (let k = 0; k < 3; k++) out[o + 12 + k] = m.axis[k] * reach;
        // The waves in a metre and the phase share one number.
        out[o + 15] = Math.round(m.ripple * 16) * 8 + wrapped(turn, TAU);
        break;
      }
      case 'blink': {
        const on = +(power > 0.5 && wrapped(p, 1) < 0.5);
        still();
        own[0] = own[5] = own[10] = on;
        own[3] = m.at[0] * (1 - on);
        own[7] = m.at[1] * (1 - on);
        own[11] = m.at[2] * (1 - on);
        break;
      }
      case 'step': {
        let walked = around.walked ?? 0,
          pace = around.pace ?? 0;
        for (let k = m.inside; k >= 0; k = motions[k].inside)
          if (motions[k].travel) {
            walked = b.walked[k];
            pace = b.swing[k] * along(motions[k].travel!, phase[k], place).pace;
            if (m.joint === 'wheel') walked = place.walked;
            break;
          }
        const g = TAU * (walked / m.stride + m.start) + (m.side < 0 ? Math.PI : 0),
          s = rest ? 0 : pace;
        // A foot on the ground goes back as evenly as the body goes forward. Longer steps than the
        // legs reach, as on a horse or a bicycle, are round.
        const even = m.stride < 4.8 * Math.sin(Math.min(1.2, Math.abs(m.angle))) * Math.max(0.1, m.at[1]),
          leg = even ? Math.asin(0.98 * Math.sin(g)) / 1.3705 : Math.sin(g);
        // The leg swings forward to a negative angle about x. The knee bends as it comes forward.
        if (m.joint === 'wheel') spin(m.axis, rest ? 0 : TAU * (walked / m.stride), m.at);
        else if (m.joint === 'body') {
          spin(m.axis, m.angle * Math.sin(g) * s, m.at);
          for (let k = 0; k < 3; k++) own[3 + k * 4] += m.by[k] * Math.abs(Math.cos(g)) * s;
        } else
          spin(m.axis, s * (m.joint === 'hip' ? -m.angle * leg : m.joint === 'arm' ? m.angle * Math.sin(g) : m.angle * 1.7 * Math.max(0, Math.cos(g)) ** 1.5), m.at);
        break;
      }
      case 'travel':
        along(m.travel!, phase[i], place);
        if (b.about[i] > 0) {
          b.about[i] = rest ? 0 : Math.max(0, b.about[i] - dt / 0.8);
          if (m.travel!.face) place.yaw += Math.PI * smooth(0, 1, b.about[i]);
        }
        stand(place, own);
        break;
    }
    if (m.inside < 0) for (let k = 0; k < 12; k++) out[o + k] = own[k];
    else {
      const q = m.inside * rows;
      for (let r = 0; r < 12; r += 4) {
        const a = out[q + r],
          c = out[q + r + 1],
          d = out[q + r + 2];
        out[o + r] = a * own[0] + c * own[4] + d * own[8];
        out[o + r + 1] = a * own[1] + c * own[5] + d * own[9];
        out[o + r + 2] = a * own[2] + c * own[6] + d * own[10];
        out[o + r + 3] = a * own[3] + c * own[7] + d * own[11] + out[q + r + 3];
      }
    }
  }
  return b;
}
// Something that never stays where it was drawn
export function roams(motions: readonly Motion[], i: number) {
  for (let k = i; k >= 0; k = motions[k].inside) if (motions[k].does === 'travel') return true;
  return false;
}
// Every place that the parts of a body can reach, to test them against trains and the camera.
// Conditions are met and not met, and long ways are walked to the end.
export function poses(motions: readonly Motion[], visit: (out: Float32Array) => void) {
  const longest = Math.max(0, ...motions.map((m) => (m.travel ? m.travel.length * (m.travel.ends === 'back' ? 2 : 1) : 0))),
    steps = Math.min(600, Math.max(24, Math.ceil(longest / 0.6)));
  const conditional = motions.some((m) => m.when);
  for (const met of conditional ? [false, true] : [false]) {
    const b = body(motions);
    motions.forEach((m, i) => (b.strength[i] = m.when ? +(met === (m.when === 'train')) : 1));
    const frozen = motions.map((m) => ({ ...m, when: undefined }));
    b.motions = frozen;
    const start = b.phase.slice();
    for (let n = 0; n < steps; n++) {
      motions.forEach((m, i) => (b.phase[i] = start[i] + (n / steps) * (m.travel ? m.travel.length * (m.travel.ends === 'back' ? 2 : 1) : 1)));
      advance(b, { dt: 0, trains: [] });
      visit(b.out);
    }
  }
}

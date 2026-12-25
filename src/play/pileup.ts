// What happens to the cars after a collision. Each one is a stiff bar between its two ends. Cars
// on the rails are masses on a wire until the push from behind or a neighbor throws them off.
// The same crash always ends the same way.
import type { Car } from '../railway/catalog.ts';
import { consist, gap, offsets, railTop, type Path } from '../railway/line.ts';
import { clamp, random } from '../math.ts';
import type { RailDot, Rails } from './rails.ts';

export interface Ground {
  rails: Rails;
  // Height of the land, and what lies beyond the table's edge
  height: (x: number, z: number) => number;
  inside: (x: number, z: number) => boolean;
  floor: number;
}
interface End {
  x: number;
  y: number;
  z: number;
  // Where it was one step ago
  px: number;
  py: number;
  pz: number;
}
export interface Wreck {
  // Which train and which car of it
  train: number;
  car: number;
  length: number;
  mass: number;
  // Along the rails while it is still on them
  railed: boolean;
  s: number;
  // Where it would be without pushes from its neighbors
  was: number;
  v: number;
  path: Path;
  model: Car;
  front: End;
  rear: End;
  roll: number;
  spin: number;
  strain: number;
  limit: number;
  loose: boolean;
  // Inside a tunnel it can't leave the track.
  under?: RailDot;
  aground: boolean;
  // Whether it touches a car that isn't its neighbor
  leaning: boolean;
}
interface Way {
  x: number;
  y: number;
  z: number;
}
interface Link {
  a: Wreck;
  b: Wreck;
  broken: boolean;
}
export interface Knock {
  type: 'clank' | 'thud';
  strength: number;
  x: number;
  y: number;
  z: number;
}
export interface Lying {
  x: number;
  y: number;
  z: number;
  // The way its front points
  dx: number;
  dy: number;
  dz: number;
  roll: number;
}
const step = 1 / 120,
  gravity = 15,
  // Half the height and width of a car
  tall = 1.85,
  wide = 1.36,
  reach = 1.42;
const end = (x: number, y: number, z: number): End => ({ x, y, z, px: x, py: y, pz: z });

export class Pileup {
  cars: Wreck[] = [];
  links: Link[] = [];
  knocks: Knock[] = [];
  time = 0;
  private ground: Ground;
  private rng: () => number;
  private left = 0;
  private calm = 0;
  constructor(ground: Ground, seed = 1) {
    this.ground = ground;
    this.rng = random(seed);
  }
  get quiet() {
    return this.calm > 0.55 || this.age > 12;
  }
  // Seconds since the last train joined. After a while everything slows down for good.
  private began = 0;
  private get age() {
    return this.time - this.began;
  }
  get derailed() {
    return this.cars.filter((car) => !car.railed).length;
  }

  // "speed" is in metres a second towards the engine's front. The car that hit leaves the rails.
  join(train: number, stock: readonly Car[], path: Path, distance: number, speed: number, hit: number, closing: number) {
    const from = offsets(stock);
    const cars = stock.map((model, car): Wreck => {
      const { length } = model;
      const wreck: Wreck = {
        train,
        car,
        length,
        mass: length * (model.kind === 'Locomotives' ? 1.9 : 1),
        railed: true,
        s: distance - from[car],
        was: 0,
        v: speed,
        path,
        model,
        front: end(0, 0, 0),
        rear: end(0, 0, 0),
        roll: 0,
        spin: 0,
        strain: 0,
        limit: 3.2 + 4.5 * this.rng(),
        loose: false,
        aground: true,
        leaning: false,
      };
      this.pose(wreck);
      return wreck;
    });
    cars.forEach((b, i) => i && this.links.push({ a: cars[i - 1], b, broken: false }));
    this.cars.push(...cars);
    this.calm = 0;
    this.began = this.time;
    this.part();
    // A push of 25 km/h is enough for the first car, a faster one takes its neighbor too.
    if (closing > 24) this.derail(cars[hit], closing / 3.6);
    if (closing > 70) {
      const next = cars[hit + (hit > stock.length / 2 ? -1 : 1)];
      if (next) this.derail(next, closing / 7);
    }
  }
  // Trains notice each other when they overlap already. Go back to where they first touched.
  private part() {
    const railed = this.cars.filter((car) => car.railed);
    for (let i = 0; i < 40; i++) {
      const close = railed.some((a, k) =>
        railed.slice(k + 1).some((b) => {
          if (a.train === b.train) return false;
          const { x, y, z } = closest(a, b, reach);
          return Math.hypot(x, y, z) < 2 * reach;
        }),
      );
      if (!close) return;
      const fastest = Math.max(1, ...railed.map((car) => Math.abs(car.v)));
      for (const car of railed) {
        car.s -= (car.v / fastest) * 0.08;
        this.pose(car);
        this.pose(car);
      }
    }
  }
  private pose(car: Wreck) {
    const [f] = consist(car.s, [car.model], [0], car.path),
      pitch = f.pitch ?? 0,
      flat = Math.cos(pitch) * (car.length / 2),
      rise = Math.sin(pitch) * (car.length / 2),
      y = (f.y ?? railTop) + tall;
    for (const [e, way] of [[car.front, 1], [car.rear, -1]] as const) {
      e.px = e.x;
      e.py = e.y;
      e.pz = e.z;
      e.x = f.x + f.dx * flat * way;
      e.y = y + rise * way;
      e.z = f.z + f.dz * flat * way;
    }
  }
  private derail(car: Wreck, force: number) {
    if (!car.railed) return;
    car.railed = false;
    const { front, rear, v, length } = car,
      dx = (front.x - rear.x) / length,
      dy = (front.y - rear.y) / length,
      dz = (front.z - rear.z) / length;
    const near = this.ground.rails.near((front.x + rear.x) / 2, (front.z + rear.z) / 2, 4)?.dot;
    if (near && this.ground.height(near.x, near.z) > near.y + 3) car.under = near;
    const { rng } = this,
      power = clamp(force / 13, 0.2, 2.4),
      // Neighbors fold to opposite sides like a ruler.
      side = ((car.car + car.train) % 2 ? 1 : -1) * (0.6 + 0.6 * rng()),
      // The cars that hit rear up, the ones behind hop.
      first = force > 9,
      up = first ? 2.2 + power * (2.2 + 1.3 * rng()) : power * (0.6 + 2.6 * rng());
    for (const [e, across, lift] of [
      [front, side * 2.3, up],
      [rear, -side * 1.5, up * (first ? 0.12 : 0.65)],
    ] as const) {
      const w = across * power;
      e.px = e.x - (dx * v - dz * w) * step;
      e.py = e.y - (dy * v + lift) * step;
      e.pz = e.z - (dz * v + dx * w) * step;
    }
    // Most tip over. Heavy engines at the front often stay on their wheels.
    car.spin = side * (first ? power * (1.1 + 1.6 * rng()) : clamp(Math.abs(v) / 8, 0.3, 1.5) * (1.2 + 3 * rng()));
  }

  // Let time pass. Returns false when everything has come to rest.
  advance(dt: number) {
    this.left += dt;
    while (this.left >= step) {
      this.left -= step;
      this.tick();
    }
    return !this.quiet;
  }
  private tick() {
    this.time += step;
    let fastest = 0;
    const tired = clamp((this.age - 3.5) / 3),
      keep = 0.9995 - 0.025 * tired;
    for (const car of this.cars) {
      if (car.railed) {
        // Brakes, and friction of locked wheels
        car.v -= Math.sign(car.v) * Math.min(Math.abs(car.v), 2.6 * step);
        car.was = car.s += car.v * step;
        this.pose(car);
        car.strain *= 0.93;
        fastest = Math.max(fastest, Math.abs(car.v));
        continue;
      }
      car.aground = car.leaning = false;
      for (const e of [car.front, car.rear]) {
        const vx = e.x - e.px,
          vy = e.y - e.py,
          vz = e.z - e.pz;
        e.px = e.x;
        e.py = e.y;
        e.pz = e.z;
        e.x += vx * keep;
        e.y += vy * keep - gravity * step * step;
        e.z += vz * keep;
      }
    }
    for (let i = 0; i < 7; i++) {
      for (const link of this.links) this.pull(link, i);
      this.touch(i === 0);
      for (const car of this.cars) if (!car.railed) this.stiffen(car);
      for (const car of this.cars) if (!car.railed) this.land(car, i === 0);
    }
    for (const car of this.cars) {
      if (!car.railed) {
        this.tumble(car, tired);
        for (const e of [car.front, car.rear])
          fastest = Math.max(fastest, Math.hypot(e.x - e.px, e.y - e.py, e.z - e.pz) / step);
        fastest = Math.max(fastest, Math.abs(car.spin) * 1.2);
        continue;
      }
      const shock = (car.s - car.was) / step;
      car.v += shock;
      car.strain += Math.abs(shock);
      this.pose(car);
      if (car.strain > car.limit) this.derail(car, Math.min(16, car.strain));
    }
    this.calm = fastest < 0.32 ? this.calm + step : 0;
  }

  // How easily a car gives way at some point between its rear (0) and front (1). On the rails it
  // only moves along them.
  private give({ front, rear, length, mass, railed }: Wreck, at: number, n: Way) {
    if (!railed) return (2 * (at * at + (1 - at) * (1 - at))) / mass;
    return (n.x * (front.x - rear.x) + n.y * (front.y - rear.y) + n.z * (front.z - rear.z)) ** 2 / length ** 2 / mass;
  }
  // The push changes its speed too, unless it only makes room.
  private push(car: Wreck, at: number, n: Way, force: number, room = false) {
    const { front, rear, length, mass } = car;
    let { x, y, z } = n,
      a = (2 * at * force) / mass,
      b = (2 * (1 - at) * force) / mass;
    if (car.railed) {
      const dx = (front.x - rear.x) / length,
        dy = (front.y - rear.y) / length,
        dz = (front.z - rear.z) / length;
      a = b = (force * (x * dx + y * dy + z * dz)) / mass;
      car.s += a;
      if (room) car.was += a;
      [x, y, z] = [dx, dy, dz];
    }
    for (const [e, d] of [[front, a], [rear, b]] as const) {
      e.x += x * d;
      e.y += y * d;
      e.z += z * d;
      if (!room) continue;
      e.px += x * d;
      e.py += y * d;
      e.pz += z * d;
    }
  }
  private speedAt({ front, rear }: Wreck, at: number) {
    const of = (now: 'x' | 'y' | 'z', then: 'px' | 'py' | 'pz') =>
      ((front[now] - front[then]) * at + (rear[now] - rear[then]) * (1 - at)) / step;
    return { x: of('x', 'px'), y: of('y', 'py'), z: of('z', 'pz') };
  }
  private pull(link: Link, pass: number) {
    if (link.broken) return;
    const { a, b } = link,
      p = a.rear,
      q = b.front,
      x = q.x - p.x,
      y = q.y - p.y,
      z = q.z - p.z,
      d = Math.hypot(x, y, z) || 1e-6;
    if (!pass && (!a.railed || !b.railed)) {
      const fold =
        ((a.front.x - a.rear.x) * (b.front.x - b.rear.x) + (a.front.z - a.rear.z) * (b.front.z - b.rear.z)) / a.length / b.length;
      if (d > gap + 1.5 || Math.abs(y) > 1.7 || fold < -0.15) {
        link.broken = true;
        this.knock('clank', 5, p);
        return;
      }
      // A car that left the rails takes its neighbor along if it pulls it far enough sideways.
      for (const [car, other] of [[a, b], [b, a]] as const) {
        if (!car.railed || other.railed) continue;
        const dx = (car.front.x - car.rear.x) / car.length,
          dz = (car.front.z - car.rear.z) / car.length;
        if (Math.abs(z * dx - x * dz) > 0.75 && Math.abs(car.v) > 1) this.derail(car, Math.abs(car.v) * 0.6);
      }
    }
    const want = clamp(d, 0.36, gap + 0.12);
    if (d === want) return;
    const n = { x: x / d, y: y / d, z: z / d },
      soft = this.give(a, 0, n) + this.give(b, 1, n);
    if (soft < 1e-3) return;
    const force = (d - want) / soft;
    this.push(a, 0, n, force);
    this.push(b, 1, n, -force);
  }
  private touch(first: boolean) {
    const { cars } = this;
    for (let i = 0; i < cars.length; i++)
      for (let j = i + 1; j < cars.length; j++) {
        const a = cars[i],
          b = cars[j];
        if (a.railed && b.railed && a.train === b.train) continue;
        // Coupled neighbors touch at their buffers already.
        const next = a.train === b.train && Math.abs(a.car - b.car) === 1;
        const mx = (a.front.x + a.rear.x - b.front.x - b.rear.x) / 2,
          mz = (a.front.z + a.rear.z - b.front.z - b.rear.z) / 2;
        if (Math.hypot(mx, mz) > (a.length + b.length) / 2 + 2 * reach) continue;
        const hit = closest(a, b, reach);
        const d = Math.hypot(hit.x, hit.y, hit.z),
          room = next ? 2 : 2 * reach;
        if (d >= room || d < 1e-5) continue;
        if (!next) a.leaning = b.leaning = true;
        const n = { x: hit.x / d, y: hit.y / d, z: hit.z / d },
          soft = this.give(a, hit.a, n) + this.give(b, hit.b, n);
        if (soft < 1e-3) continue;
        // Make room gently, so that two bodies that overlap don't shoot apart.
        if (first) {
          const out = Math.min((room - d) * 0.12, 0.006) / soft;
          this.push(a, hit.a, n, out, true);
          this.push(b, hit.b, n, -out, true);
        }
        // Then stop them from getting any closer.
        const va = this.speedAt(a, hit.a),
          vb = this.speedAt(b, hit.b),
          closing = -((va.x - vb.x) * n.x + (va.y - vb.y) * n.y + (va.z - vb.z) * n.z);
        if (closing <= 0) continue;
        const force = (closing * step * 1.06) / soft;
        this.push(a, hit.a, n, force);
        this.push(b, hit.b, n, -force);
        for (const [car, sign] of [[a, 1], [b, -1]] as const) {
          if (car.railed) continue;
          const across =
            (hit.z * (car.front.x - car.rear.x) - hit.x * (car.front.z - car.rear.z)) / car.length / d;
          car.spin += sign * across * Math.min(closing, 12) * 0.16;
        }
        if (first && closing > 1.6)
          this.knock('clank', closing, { x: a.rear.x + (a.front.x - a.rear.x) * hit.a, y: a.rear.y, z: a.rear.z + (a.front.z - a.rear.z) * hit.a }, 0.03);
      }
  }
  private stiffen(car: Wreck) {
    const { front: a, rear: b, length } = car,
      x = a.x - b.x,
      y = a.y - b.y,
      z = a.z - b.z,
      d = Math.hypot(x, y, z) || 1e-6,
      w = (d - length) / d / 2;
    a.x -= x * w;
    a.y -= y * w;
    a.z -= z * w;
    b.x += x * w;
    b.y += y * w;
    b.z += z * w;
  }
  private support(e: End, bottom: number) {
    const { rails, height, inside, floor } = this.ground;
    const deck = rails.near(e.x, e.z, 2.3, (dot) => dot.y < bottom + 1.1)?.dot;
    const land = inside(e.x, e.z) ? height(e.x, e.z) : floor;
    return deck && deck.y - 0.17 > land ? deck.y - 0.17 : land;
  }
  private land(car: Wreck, first: boolean) {
    const stand = Math.abs(Math.cos(car.roll)) * tall + Math.abs(Math.sin(car.roll)) * wide;
    for (const e of [car.front, car.rear]) {
      let ground: number;
      if (car.under) {
        // Stay between the tunnel walls.
        const near = this.ground.rails.near(e.x, e.z, 9, (dot) => dot.run === car.under!.run)?.dot ?? car.under;
        const out = this.ground.height(near.x, near.z) < near.y + 3,
          across = (e.z - near.z) * near.dx - (e.x - near.x) * near.dz,
          over = clamp(across, -0.75, 0.75) - across;
        if (out) car.under = undefined;
        else {
          e.x -= near.dz * over;
          e.z += near.dx * over;
        }
        ground = near.y - 0.17;
      } else {
        ground = this.support(e, e.y - stand);
        // A steep bank stops a car like a wall.
        if (ground > e.y - stand + 1.15) {
          e.x = e.px;
          e.z = e.pz;
          ground = this.support(e, e.y - stand);
          ground = Math.min(ground, e.y - stand + 0.35);
        }
      }
      const low = ground + stand;
      if (e.y > low + 0.02) continue;
      car.aground = true;
      if (!first) {
        const lift = Math.max(0, low - e.y);
        e.y += lift;
        e.py += lift;
        continue;
      }
      const fall = (e.py - e.y) / step;
      if (fall > 2.2) this.knock('thud', fall, e, 0.03);
      e.y = Math.max(e.y, low);
      // Lands without a bounce
      e.py = Math.max(e.py, e.y - 0.4 * step);
      // Wheels plough through the ballast. They resist more when they slide sideways.
      const { front, rear, length } = car,
        dx = (front.x - rear.x) / length,
        dz = (front.z - rear.z) / length,
        vx = (e.x - e.px) / step,
        vz = (e.z - e.pz) / step;
      let ahead = vx * dx + vz * dz,
        across = vz * dx - vx * dz;
      ahead -= Math.sign(ahead) * Math.min(Math.abs(ahead), 5 * step);
      across -= Math.sign(across) * Math.min(Math.abs(across), 8 * step);
      e.px = e.x - (ahead * dx - across * dz) * step;
      e.pz = e.z - (ahead * dz + across * dx) * step;
    }
  }
  // Rest on the wheels, on one side or on the roof, with a hump between them
  private tumble(car: Wreck, tired: number) {
    // On top of another car it can't roll freely either.
    if (car.leaning) car.spin *= 1 - 3.5 * step;
    car.spin *= 1 - 5 * tired * step;
    if (car.aground) {
      car.spin -= 11 * Math.sin(4 * car.roll) * step;
      car.spin *= 1 - 2 * step;
    }
    car.spin = clamp(car.spin, -5, 5);
    car.roll += car.spin * step;
    const rest = Math.round(car.roll / (Math.PI / 2)) * (Math.PI / 2);
    if (car.aground && Math.abs(car.spin) < 0.12 && Math.abs(car.roll - rest) < 0.02) {
      car.spin = 0;
      car.roll = rest;
    }
  }
  private last = new Map<string, number>();
  private knock(type: Knock['type'], strength: number, { x, y, z }: { x: number; y: number; z: number }, pause = 0) {
    if (this.time - (this.last.get(type) ?? -1) < pause + 0.045) return;
    this.last.set(type, this.time);
    this.knocks.push({ type, strength, x, y, z });
  }

  // Where to draw each car: the middle of its wheels, as for a car on the rails
  lying(car: Wreck): Lying {
    if (car.railed) {
      const [f] = consist(car.s, [car.model], [0], car.path),
        pitch = f.pitch ?? 0;
      return {
        x: f.x,
        y: f.y ?? railTop,
        z: f.z,
        dx: f.dx * Math.cos(pitch),
        dy: Math.sin(pitch),
        dz: f.dz * Math.cos(pitch),
        roll: 0,
      };
    }
    const { front: a, rear: b, length, roll } = car,
      dx = (a.x - b.x) / length,
      dy = (a.y - b.y) / length,
      dz = (a.z - b.z) / length,
      flat = Math.hypot(dx, dz) || 1e-6,
      // Down from the middle of the body to the rails, after pitch and roll
      c = Math.cos(roll) * tall,
      s = Math.sin(roll) * tall;
    return {
      x: (a.x + b.x) / 2 + ((dx * dy) / flat) * c - (dz / flat) * -s,
      y: (a.y + b.y) / 2 - flat * c,
      z: (a.z + b.z) / 2 + ((dz * dy) / flat) * c + (dx / flat) * -s,
      dx,
      dy,
      dz,
      roll,
    };
  }
}
// The nearest points of two bars, as shares counted from the rear, and the way from b to a
function closest(a: Wreck, b: Wreck, inset: number) {
  const u = { x: a.front.x - a.rear.x, y: a.front.y - a.rear.y, z: a.front.z - a.rear.z },
    v = { x: b.front.x - b.rear.x, y: b.front.y - b.rear.y, z: b.front.z - b.rear.z },
    w = { x: a.rear.x - b.rear.x, y: a.rear.y - b.rear.y, z: a.rear.z - b.rear.z };
  const uu = u.x * u.x + u.y * u.y + u.z * u.z,
    vv = v.x * v.x + v.y * v.y + v.z * v.z,
    uv = u.x * v.x + u.y * v.y + u.z * v.z,
    uw = u.x * w.x + u.y * w.y + u.z * w.z,
    vw = v.x * w.x + v.y * w.y + v.z * w.z,
    det = uu * vv - uv * uv;
  // Round ends: the bar inside each body is shorter than the body.
  const i = inset / a.length,
    j = inset / b.length;
  let s = det > 1e-6 * uu * vv ? clamp((uv * vw - vv * uw) / det, i, 1 - i) : 0.5;
  const t = clamp((uv * s + vw) / vv, j, 1 - j);
  s = clamp((uv * t - uw) / uu, i, 1 - i);
  return {
    a: s,
    b: t,
    x: w.x + u.x * s - v.x * t,
    y: w.y + u.y * s - v.y * t,
    z: w.z + u.z * s - v.z * t,
  };
}

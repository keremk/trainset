// The track as a signal box sees it: lines that meet at points, with signals along them.
// Every line runs from one joint to another in the same sense, so a train only ever travels
// along the lines (1) or back (-1). Distances are table millimetres.
import type { Connection, RailPoint, Route, Run, Track } from '../track/network.ts';
import { bufferMargin } from '../track/drive.ts';
import { Bridge } from './bridge.ts';

export type Way = 1 | -1;
export const other = (way: Way) => -way as Way;
export interface Points {
  id: string;
  // Counted from the left of the table, for labels
  number: number;
  joint: string;
  // Trains that travel this way choose a leg here. Trains that come from a leg set it.
  way: Way;
  legs: Run[];
  set: number;
}
export type Aspect = 'red' | 'yellow' | 'green';
export interface Signal {
  id: string;
  run: Run;
  s: number;
  // Beside the track: right (1) or left (-1) of a train that travels along the line
  side: Way;
  // Kept at red by the player
  held: boolean;
  // What a train sees that travels along the line, and back
  along: Aspect;
  back: Aspect;
}
export interface Stretch {
  run: Run;
  // From where to where, in the direction of travel
  from: number;
  to: number;
  // How far away this stretch begins
  away: number;
}
export const turnedPoint = (p: RailPoint): RailPoint => ({ ...p, yaw: p.yaw + Math.PI, grade: -p.grade });
// The same rails for a train that travels the other way
export const reversedRoute = (route: Route): Route => ({
  ...route,
  name: route.name + '~',
  at: (s) => turnedPoint(route.at(route.length - s)),
});
// The rails of the two legs only part completely after this distance.
export const fouling = 260;
// Trains keep this far from an open pit. There the tracks of a turntable are wide enough apart.
export const pitMargin = 45;
// How far buffers may reach over each end of a bridge that turns
export const overhang = 14;

export class Yard {
  readonly track: Track;
  readonly points: Points[] = [];
  signals: Signal[] = [];
  readonly bridges: Bridge[];
  // Counts changes, for whoever keeps something that depends on the points
  version = 0;
  private outs = new Map<string, Run[]>();
  private ins = new Map<string, Run[]>();
  private forks = new Map<string, Points>();
  private spokes = new Map<string, { bridge: Bridge; track: Connection }>();

  constructor(track: Track) {
    this.track = track;
    this.bridges = track.turntables.map((table) => new Bridge(table));
    for (const bridge of this.bridges)
      for (const track of bridge.table.tracks) this.spokes.set(this.joint(track.run, -track.way as Way), { bridge, track });
    const add = (map: Map<string, Run[]>, joint: string, run: Run) => map.set(joint, [...(map.get(joint) ?? []), run]);
    for (const run of track.runs) {
      add(this.outs, run.line.from, run);
      add(this.ins, run.line.to, run);
    }
    for (const [way, map] of [[1, this.outs], [-1, this.ins]] as const)
      for (const [joint, legs] of map)
        if (legs.length > 1) {
          const points: Points = { id: joint + (way > 0 ? '>' : '<'), number: 0, joint, way, legs, set: 0 };
          this.points.push(points);
          this.forks.set(points.id, points);
        }
    this.points.sort((a, b) => this.toe(a).x - this.toe(b).x || this.toe(a).z - this.toe(b).z);
    this.points.forEach((p, i) => (p.number = i + 1));
    // Straight on, unless a train needs something else.
    for (const p of this.points) {
      const straight = p.legs.findIndex((run) => {
        const step = p.way > 0 ? run.line.pieces[0] : run.line.pieces.at(-1);
        return typeof step === 'object' && step.path === 'through';
      });
      p.set = Math.max(0, straight);
    }
  }

  // Where the blades are
  toe({ legs, way }: Points): RailPoint {
    return this.track.sample(legs[0], way > 0 ? 0 : legs[0].length);
  }
  // A place on one leg, counted from the blades
  leg(p: Points, i: number, distance: number): RailPoint {
    const run = p.legs[i];
    return this.track.sample(run, p.way > 0 ? distance : run.length - distance);
  }
  joint = (run: Run, way: Way) => (way > 0 ? run.line.to : run.line.from);
  // Points that a train chooses when it leaves this joint the given way
  fork = (joint: string, way: Way) => this.forks.get(joint + (way > 0 ? '>' : '<'));

  // The line that a train reaches from the end (1) or the start (-1) of this one
  next(run: Run, way: Way): Run | undefined {
    if (run.table) return this.bridge(run)!.linked(way)?.run;
    const spoke = this.spoke(run, way);
    if (spoke) return spoke.bridge.linked(spoke.track.way)?.run === run ? spoke.bridge.deck : undefined;
    const joint = this.joint(run, way),
      fork = this.fork(joint, way);
    return fork ? fork.legs[fork.set] : (way > 0 ? this.outs : this.ins).get(joint)?.[0];
  }
  // The turntable that a line leads to this way
  spoke = (run: Run, way: Way) => this.spokes.get(this.joint(run, way));
  bridge = (run: Run) => this.bridges.find((b) => b.deck === run);
  // How far a train stays from the end of a line that leads no farther
  margin(run: Run, way: Way) {
    return run.table ? 5 : this.spoke(run, way) ? pitMargin : bufferMargin;
  }
  // The first and the last place on a route for the end of a train that is nearest to its start
  room({ path, length, closed }: Route, size: number): [number, number] {
    if (closed) return [0, length];
    const [first, last] = [path[0], path.at(-1)!];
    return [first.table ? -overhang : this.spoke(first, -1) ? pitMargin : 5, length + (last.table ? overhang : -this.margin(last, 1)) - size];
  }
  turn(p: Points, leg = (p.set + 1) % p.legs.length) {
    if (p.set === leg) return false;
    p.set = leg;
    this.version++;
    return true;
  }
  // Points that lead a train the wrong way are pushed over by its wheels.
  trail(from: Run, way: Way) {
    const p = this.fork(this.joint(from, way), other(way));
    return !!p && this.turn(p, p.legs.indexOf(from)) ? p : undefined;
  }
  // Let every line in this list lead to the one after it.
  arrange(over: readonly string[], closed: boolean) {
    const runs = over.map((id) => this.track.runs.find((run) => run.id === id)!);
    runs.forEach((run, i) => {
      const next = runs[i + 1] ?? (closed ? runs[0] : undefined);
      if (!next) return;
      const ahead = this.fork(run.line.to, 1);
      if (ahead?.legs.includes(next)) this.turn(ahead, ahead.legs.indexOf(next));
      this.trail(run, 1);
    });
  }

  // What lies ahead, line by line, as the points are set now
  *ahead(run: Run, s: number, way: Way, reach: number): Generator<Stretch> {
    let away = 0,
      now: Run | undefined = run;
    while (now && away < reach) {
      const to = way > 0 ? now.length : 0;
      yield { run: now, from: s, to, away };
      away += Math.abs(to - s);
      now = this.next(now, way);
      if (now) s = way > 0 ? 0 : now.length;
    }
  }

  // The whole way of a train through this line, for cameras that look ahead and plan
  route(run: Run): Route {
    const path = [run];
    let closed = false;
    for (let now = this.next(run, 1); now; now = this.next(now, 1)) {
      if (now === run) closed = true;
      if (path.includes(now)) break;
      path.push(now);
    }
    if (closed) {
      // The same loop has the same name wherever the train is.
      const { runs } = this.track,
        first = path.reduce((a, b) => (runs.indexOf(b) < runs.indexOf(a) ? b : a));
      path.push(...path.splice(0, path.indexOf(first)));
    } else
      for (let now = this.next(run, -1); now && !path.includes(now); now = this.next(now, -1)) path.unshift(now);
    const length = path.reduce((sum, run) => sum + run.length, 0),
      { track } = this;
    // The same bridge leads another way after it has turned.
    const set = path.map((run) => this.bridge(run)).map((b) => (b ? '@' + b.yaw.toFixed(2) : ''));
    return {
      name: (closed ? 'loop:' : 'line:') + path.map((run, i) => run.id + set[i]).join('+'),
      closed,
      length,
      path,
      at(s) {
        s = closed ? ((s % length) + length) % length : Math.min(length, Math.max(0, s));
        for (const run of path) {
          if (s <= run.length) return track.sample(run, s);
          s -= run.length;
        }
        return track.sample(path.at(-1)!, path.at(-1)!.length);
      },
    };
  }

  // Lines that trains can reach from one another, whatever the points say
  regions(): Run[][] {
    const region = new Map<string, Run[]>(),
      // All tracks of a turntable meet on its bridge.
      ends = (run: Run) => (run.table ? [run.id + ':'] : ([-1, 1] as const).map((way) => (this.spoke(run, way) ? this.spoke(run, way)!.bridge.deck.id + ':' : this.joint(run, way))));
    for (const run of [...this.track.runs, ...this.bridges.map((b) => b.deck)]) {
      const all = [...new Set([...ends(run).flatMap((joint) => region.get(joint) ?? []), run])];
      for (const r of all) for (const joint of ends(r)) region.set(joint, all);
    }
    return [...new Set(region.values())];
  }
}

// Which leg of these points a route of the timetable uses, if it comes past them at all
export function legOf(points: Points, over: readonly string[]) {
  const i = points.legs.findIndex((run) => over.includes(run.id));
  return i < 0 ? undefined : i;
}
// The timetable's answer to a tap on points: the route over another leg that changes the least
export function otherRoute(track: Track, now: string, points: Points): string | undefined {
  const { over } = track.routes.find((r) => r.id === now)!,
    leg = legOf(points, over) ?? points.set;
  let best: string | undefined,
    most = -Infinity;
  for (const route of track.routes) {
    const there = legOf(points, route.over);
    if (route.id === now || there === undefined || there === leg) continue;
    const shared = route.over.filter((id) => over.includes(id)).length,
      score = shared - (route.over.length - shared) * 0.1;
    if (score > most) [best, most] = [route.id, score];
  }
  return best;
}

// Where signals would stand on a prototype: before every junction, and between them on a long
// line. "free" says how much room there is for a post on one side, or nothing where it can't stand.
export function placeSignals(yard: Yard, free: (run: Run, s: number, side: Way) => number | undefined) {
  const signals: Signal[] = [];
  const junction = (joint: string) => !!yard.fork(joint, 1) || !!yard.fork(joint, -1);
  function put(run: Run, s: number, towards: Way | 0) {
    // Look a little farther from the junction for a good place, or to both sides on an open line.
    for (let i = 0; i <= 18; i++) {
      const d = i * 45,
        tries = towards ? [s + towards * d] : i ? [s + d, s - d] : [s];
      for (const at of tries) {
        if (at < 90 || at > run.length - 90) continue;
        if (signals.some((o) => o.run === run && Math.abs(o.s - at) < 620)) continue;
        const right = free(run, at, 1),
          left = free(run, at, -1);
        if (right === undefined && left === undefined) continue;
        const side: Way = (right ?? -1) >= (left ?? -1) - 0.8 ? 1 : -1;
        signals.push({ id: run.id + '@' + Math.round(at), run, s: at, side, held: false, along: 'green', back: 'green' });
        return;
      }
    }
  }
  for (const run of yard.track.runs) {
    const { from, to } = run.line,
      a = junction(from),
      b = junction(to),
      pit = { from: !!yard.spoke(run, -1), to: !!yard.spoke(run, 1) },
      dead = { from: pit.from || !yard.next(run, -1), to: pit.to || !yard.next(run, 1) };
    // Wait clear of a train that comes in on the other leg.
    const before = yard.fork(to, -1) ? 340 : 120,
      after = yard.fork(from, 1) ? 340 : 120;
    if (b && run.length > 420) put(run, run.length - before, -1);
    if (a && (dead.to || run.length > 2400)) put(run, after, 1);
    // Whoever works the turntable also calls the engines.
    if (pit.from || pit.to) continue;
    const extra = a || b ? Math.floor(run.length / 3600) : Math.min(4, Math.max(3, Math.round(run.length / 2300)));
    for (let i = 0; i < extra; i++) put(run, (run.length * (i + (a || b ? 1 : 0.62))) / (extra + (a || b ? 1 : 0)), 0);
  }
  return (yard.signals = signals);
}

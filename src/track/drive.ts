import { initialLayout, trainLength as lengthOf } from '../railway/layout.ts';
import { scale } from '../railway/line.ts';
import type { Route, Track } from './network.ts';
import { network } from './plan.ts';

// This short train fits completely beyond the final turnout on both sidings.
// Its order, colours and wheelbases live outside the track description.
export const mm = 1000 / scale;
export const freight = ['shunter', 'tank', 'van'] as const;
export const trainLength = lengthOf(initialLayout([], freight).train) * mm;
export const bufferMargin = 36;

export class Drive {
  readonly track: Track;
  route: Route;
  size = trainLength;
  limit = 285;
  constructor(track: Track = network) {
    this.track = track;
    this.route = track.route(track.routes[0].id);
  }
  // One continuous loop without pieces, routes or slopes.
  get single() {
    return this.track.single;
  }
  pending?: string;
  front = 1360;
  direction = 1;
  distance = 0;
  playing = true;
  wait = 0;
  speed = 230;
  pace = 1;

  get clear() {
    // All wheels, buffers and couplings must be on the shared line.
    return this.front >= this.size + 5 && this.front < this.track.shared - 5;
  }

  // How far the train's position moves when it changes routes where it stands. It must stand
  // on lines that both routes run through in the same order.
  private offset(next: Route) {
    if (this.clear) return 0;
    if (!this.track.anywhere) return undefined;
    const rear = this.front - this.size - 5;
    if (rear < 0) return undefined;
    let s = 0;
    for (const [i, run] of this.route.path.entries()) {
      if (rear < s + run.length) {
        let there = 0;
        const j = next.path.indexOf(run);
        if (j < 0) return undefined;
        for (let k = 0; k < j; k++) there += next.path[k].length;
        let end = s + run.length;
        for (let k = 1; end < this.front + 5; k++) {
          if (!this.route.path[i + k] || next.path[j + k] !== this.route.path[i + k]) return undefined;
          end += this.route.path[i + k].length;
        }
        return there - s;
      }
      s += run.length;
    }
    return undefined;
  }

  select(id: string) {
    if (this.track.routes.length < 2) return;
    this.pending = id === this.route.name ? undefined : id;
    if (!this.pending) return;
    const next = this.track.route(this.pending),
      move = this.offset(next);
    if (move === undefined) return;
    this.route = next;
    this.front += move;
    this.pending = undefined;
  }

  restart() {
    if (this.track.anywhere) this.front = Math.min(this.track.approach, this.route.length - bufferMargin);
    else this.front = this.track.approach;
    this.direction = 1;
    this.wait = 0;
    this.speed = 220;
    this.playing = true;
    if (this.pending) this.select(this.pending);
  }

  reverse() {
    this.wait = 0;
    this.speed = 0;
    this.direction *= -1;
  }

  seek(fraction: number) {
    const { length, closed } = this.route;
    const target = Math.min(1, Math.max(0, fraction)) * length;
    // Keep the thumb at the right edge while paused. The route wraps the
    // sampled pose, then step() wraps the distance when playback resumes.
    const next = closed ? target : Math.max(this.size + 5, Math.min(target, length - bufferMargin));
    this.distance += next - this.front;
    this.front = next;
    this.wait = 0;
    if (this.pending) this.select(this.pending);
  }

  step(dt: number) {
    if (!this.playing) return;
    dt = Math.min(0.1, dt) * this.pace;
    if (this.wait > 0) {
      this.wait = Math.max(0, this.wait - dt);
      if (!this.wait) this.reverse();
      return;
    }
    const { length, closed } = this.route,
      { approach } = this.track;
    const stop =
      this.direction > 0
        ? length - bufferMargin
        : this.front > approach && !this.track.anywhere
          ? approach
          : this.size + 5;
    const remaining = closed ? Infinity : Math.abs(stop - this.front);
    const acceleration = 210;
    this.speed = Math.min(
      this.limit,
      this.speed + dt * acceleration,
      Math.sqrt(2 * acceleration * remaining),
    );
    const d = Math.min(this.speed * dt, remaining);
    this.distance += this.direction * d;
    this.front += this.direction * d;
    if (closed) this.front = (this.front + length) % length;
    else if (remaining <= d) {
      this.front = stop;
      this.speed = 0;
      this.wait = 1.8;
    }
    if (this.pending && (this.clear || this.track.anywhere)) this.select(this.pending);
  }
}

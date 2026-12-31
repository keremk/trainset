// The bridge of a turntable. It carries a train from one track to another, and it can turn that
// train round. Trains know its two ends as the ends of an ordinary line, which leads nowhere while
// the bridge turns.
import { aim, towards, type Connection, type Run, type Turntable } from '../track/network.ts';
import { turntable } from '../track/parts.ts';

const { positions, step } = turntable,
  rad = Math.PI / 180,
  // Degrees a second at full speed. A real one takes about a minute for one turn.
  fast = 20;
export const opposite = (position: number) => ((position + positions / 2 - 1) % positions) + 1;
const wrap = (position: number) => ((((position - 1) % positions) + positions) % positions) + 1;

// What a player can ask of a bridge: go to the track with this number, to the next one clockwise or
// the other way, or turn half round.
export type Wish = number | 'next' | 'back' | 'half';
export const alreadyThere = 'The turntable is already at this track';

export class Bridge {
  readonly table: Turntable;
  // The track that the far end of the bridge points at. The near end points at the one across.
  end: number;
  private from = 0;
  private by = 0;
  private gone = 0;
  private time = 0;

  constructor(table: Turntable) {
    this.table = table;
    this.end = table.home;
    this.rest();
  }
  get deck(): Run {
    return this.table.deck;
  }
  get moving() {
    return this.gone < this.time;
  }
  get yaw() {
    return this.deck.parts[0].start.yaw;
  }
  private rest() {
    this.gone = this.time = 0;
    aim(this.table, towards(this.table, this.end));
  }
  // The track at its far (1) or its near end (-1), whichever sense that has
  track(way: 1 | -1) {
    const position = way > 0 ? this.end : opposite(this.end);
    return this.table.tracks.find((c) => c.position === position);
  }
  faces = (position: number) => !this.moving && (this.end === position || opposite(this.end) === position);
  // The line that a train reaches over the far (1) or the near end (-1). Its own sense has to go on.
  linked(way: 1 | -1): Connection | undefined {
    if (this.moving) return;
    const there = this.track(way);
    return there?.way === way ? there : undefined;
  }
  // The same bridge, counted from its other end. Nothing moves.
  flip() {
    this.end = opposite(this.end);
    if (this.moving) this.from += 180;
    aim(this.table, this.yaw + Math.PI);
  }
  // Set off for a track with one end, or with the one that is nearer to it. Then there are one step to
  // the next track, and half a turn.
  go(position: number, end?: 1 | -1) {
    const there = (end ? [end > 0 ? position : opposite(position)] : [position, opposite(position)]).map((p) => {
      const d = wrap(p - this.end + 1) - 1;
      return (d > positions / 2 ? d - positions : d) * step;
    });
    return this.turn(there.reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a)));
  }
  next(side: 1 | -1) {
    const there = this.table.tracks
      .flatMap(({ position }) => [position, opposite(position)])
      .map((p) => wrap((p - this.end) * side + 1) - 1)
      .filter((d) => d > 0);
    return this.turn(Math.min(...there, positions / 2) * step * side);
  }
  half() {
    return this.turn(180);
  }
  // The bridge is already where this wish would bring it.
  granted = (wish: Wish) => typeof wish === 'number' && this.faces(wish);
  private turn(degrees: number) {
    if (this.moving || !degrees) return false;
    this.from = (this.yaw - this.table.yaw) / rad;
    this.by = degrees;
    this.gone = 0;
    this.time = Math.abs(degrees) / fast + 1.2;
    this.end = wrap(this.end + Math.round(degrees / step));
    return true;
  }
  // True while it turns, and once more when it has arrived
  update(dt: number) {
    if (!this.moving) return false;
    this.gone = Math.min(this.time, this.gone + dt);
    if (!this.moving) this.rest();
    else {
      // It gets going and slows down for a second each.
      const t = this.gone / this.time,
        soft = Math.min(0.5, 1.2 / this.time),
        v = 1 / (1 - soft),
        way = t < soft ? (v * t * t) / (2 * soft) : t > 1 - soft ? 1 - (v * (1 - t) ** 2) / (2 * soft) : v * (t - soft / 2);
      aim(this.table, this.table.yaw + (this.from + this.by * way) * rad);
    }
    return true;
  }
  // Where it is, for whoever has to put it back
  get state() {
    const { end, from, by, gone, time } = this;
    return { end, from, by, gone, time };
  }
  set state(state) {
    Object.assign(this, state);
    if (!this.moving) this.rest();
    else {
      this.gone -= 1e-6;
      this.update(1e-6);
    }
  }
}

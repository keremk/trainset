// Quick look-ups of the nearest rails, for signals beside the track and cars that have left it.
import type { Run, Track } from '../track/network.ts';
import type { Frame } from '../railway/line.ts';
import type { RailPoint } from '../track/network.ts';
import type { Way } from './yard.ts';

export interface RailDot {
  x: number;
  y: number;
  z: number;
  dx: number;
  dz: number;
  run: Run;
  s: number;
}
const step = 5,
  square = 6;
export class Rails {
  private squares = new Map<number, RailDot[]>();
  readonly dots: RailDot[] = [];
  private flat: number;
  // "flat" is the rail height of a track whose frames have none.
  constructor(track: Track, scene: (p: RailPoint) => Frame, flat = 0) {
    this.flat = flat;
    for (const run of track.runs) {
      const n = Math.max(1, Math.ceil(run.length / step));
      for (let i = 0; i <= n; i++) {
        const s = (run.length * i) / n,
          { x, z, dx, dz, y } = scene(track.sample(run, s));
        const dot = { x, y: y ?? this.flat, z, dx, dz, run, s },
          key = this.key(x, z);
        this.dots.push(dot);
        this.squares.set(key, [...(this.squares.get(key) ?? []), dot]);
      }
    }
  }
  private key = (x: number, z: number) => Math.floor(x / square) * 4096 + Math.floor(z / square);
  near(x: number, z: number, reach: number, fits: (dot: RailDot) => boolean = () => true) {
    let best: RailDot | undefined,
      far = reach * reach;
    for (let a = Math.floor((x - reach) / square); a <= Math.floor((x + reach) / square); a++)
      for (let b = Math.floor((z - reach) / square); b <= Math.floor((z + reach) / square); b++)
        for (const dot of this.squares.get(a * 4096 + b) ?? []) {
          const d = (dot.x - x) ** 2 + (dot.z - z) ** 2;
          if (d < far && fits(dot)) [best, far] = [dot, d];
        }
    return best && { dot: best, distance: Math.sqrt(far) };
  }
  // Beside the track, right (1) or left (-1) of a train that travels along the line
  beside(dot: { x: number; z: number; dx: number; dz: number }, side: Way, offset: number) {
    return { x: dot.x - dot.dz * side * offset, z: dot.z + dot.dx * side * offset };
  }
}
// The middle of a signal post is this far from the middle of its track.
export const postOffset = 2.5;
// The room for a post, in metres to the middle of the nearest other track
export function postRoom(rails: Rails, frame: Frame & { y?: number }, side: Way, own: { run: Run; s: number }) {
  const { x, z } = rails.beside(frame, side, postOffset);
  const near = rails.near(x, z, 9, (dot) => dot.run !== own.run || Math.abs(dot.s - own.s) > 120);
  const room = near?.distance ?? 9;
  return room < 2.3 ? undefined : room;
}

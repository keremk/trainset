// What the owner and the design tool both need to know about a track, worked out from its pieces.
import { deck, type Result, type Spot } from '../track/design.ts';
import { pitMargin } from '../play/yard.ts';
import { bufferMargin } from '../track/drive.ts';
import { countPieces, stallsOf, steepestGrade, unit, type Network, type Run, type Track, type Turntable } from '../track/network.ts';
import { curves, turntable } from '../track/parts.ts';
import { shopping, type Shopping } from '../track/shopping.ts';

export interface Fact {
  id: 'size' | 'length' | 'gap' | 'curve' | 'slope' | 'height' | 'clear' | 'pieces' | 'train' | 'turnouts' | 'turntable';
  label: string;
  value: string;
}
export const euro = (value: number) =>
  '€' + value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const radiusNames: Record<number, string> = { 360: 'R1', 437.5: 'R2', 515: 'R3', 579.3: 'R4', 643.6: 'R5', 1114.6: 'R9' };

export function tableOf(track: Network) {
  const xs = track.outline.map((p) => p[0]),
    zs = track.outline.map((p) => p[1]);
  return [Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)] as const;
}
export function factsOf(track: Network, crossings: Result['crossings'] = []) {
  const { counts } = countPieces(track.runs);
  const list = shopping(track);
  const radii = Object.keys(counts).flatMap((sku) => (curves[+sku] ? [curves[+sku][0]] : []));
  const heights = track.runs.flatMap((run) =>
    Array.from({ length: 41 }, (_, i) => track.sample(run, (run.length * i) / 40).y),
  );
  const [low, high] = [Math.min(...heights), Math.max(...heights)];
  const gap = Math.max(0, ...Object.values(track.closures).map((c) => c.gap));
  const grade = 100 * steepestGrade(track);
  const [width, depth] = tableOf(track);
  const metre = (mm: number) => (mm / 1000).toFixed(2);
  const length = track.runs.reduce((n, run) => n + run.length, 0);
  const turnouts = list.motors.need;
  const facts: Fact[] = [
    { id: 'size', label: 'Table', value: metre(width) + ' × ' + metre(depth) + ' m' },
    { id: 'gap', label: 'Track closes', value: gap < 0.05 ? 'exactly' : 'within ' + gap.toFixed(1) + ' mm' },
  ];
  if (radii.length) {
    const tight = Math.min(...radii);
    facts.push({ id: 'curve', label: 'Tightest curve', value: (radiusNames[tight] ?? 'Radius') + ', ' + tight + ' mm' });
  }
  facts.push({ id: 'slope', label: 'Steepest slope', value: grade < 0.05 ? 'level' : grade.toFixed(1) + '%' });
  if (high - low > 1) facts.push({ id: 'height', label: 'Climb', value: Math.round(high - low) + ' mm' });
  if (crossings.length)
    facts.push({
      id: 'clear',
      label: crossings.length > 1 ? 'Lowest overpass' : 'Overpass',
      value: Math.round(Math.min(...crossings.map((c) => c.clear))) + ' mm clear',
    });
  facts.push(
    { id: 'turnouts', label: 'Turnouts', value: String(turnouts) },
    ...track.turntables.map((t): Fact => ({ id: 'turntable', label: t.name, value: t.tracks.length + ' tracks' })),
    { id: 'train', label: 'Longest train', value: metre(track.capacity) + ' m' },
    { id: 'length', label: 'Track length', value: metre(length) + ' m' },
    { id: 'pieces', label: 'C Track pieces', value: list.pieces + ', from ' + euro(list.cost) },
  );
  return { facts, list: list as Shopping, gap, grade, width, depth };
}

const r1 = (v: number) => Math.round(v * 10) / 10;
// Points along every line in scene metres: x, z and rail height above the table top.
export function pathOf(track: Network, every = 9) {
  return track.runs.map((run) => {
    const n = Math.max(1, Math.round((run.length * unit) / every));
    return {
      line: run.id,
      points: Array.from({ length: n + 1 }, (_, i) => {
        const p = track.sample(run, (run.length * i) / n);
        return [r1((p.x - track.center.x) * unit), r1((p.z - track.center.z) * unit), r1(p.y * unit)] as const;
      }),
    };
  });
}
export function placesOf(track: Network, places: readonly Spot[]) {
  return places.map((p) => ({
    id: p.id,
    name: p.name,
    kind: p.kind,
    at: [r1((p.x - track.center.x) * unit), r1((p.z - track.center.z) * unit)] as const,
    rail: r1(p.height * unit),
    degrees: Math.round(p.degrees * 10) / 10,
    length: r1(p.length * unit),
  }));
}
// ---- Turntables, in scene metres
// The longest engine that the bridge carries, with its tender
export const longestOnBridge = (turntable.deck + 28) * unit;
// How much can stand on a stall between the pit and the buffer stop
export const roomOf = (run: Run) => (run.length - pitMargin - bufferMargin) * unit;
export const turntablesOf = (track: Track) => {
  const stalls = stallsOf(track);
  return track.turntables.map((t) => ({
    id: t.id,
    name: t.name,
    at: [r1((t.x - track.center.x) * unit), r1((t.z - track.center.z) * unit)] as const,
    rail: r1(t.y * unit),
    pitRadius: r1((turntable.pit / 2) * unit),
    longestEngine: r1(longestOnBridge),
    tracks: t.tracks.map(({ position, run }, i) => ({
      // As on the dial
      number: i + 1,
      line: run.id,
      // Clockwise from +x, seen from above
      angle: Math.round((((t.yaw / Math.PI) * 180 + (position - 1) * turntable.step) % 360 + 360) % 360),
      ...(stalls.some((s) => s.run === run)
        ? { from: r1((turntable.deck / 2) * unit), bufferStop: r1((turntable.deck / 2 + run.length) * unit), room: r1(roomOf(run)) }
        : { leadsTo: 'the rest of the railway' }),
    })),
  }));
};
// A camera that looks over the bridge into the stalls
export function turntableView(track: Track, t: Turntable) {
  let [x, z] = [0, 0];
  for (const { position } of stallsOf(track).filter((s) => s.table === t)) {
    const a = t.yaw + ((position - 1) * turntable.step * Math.PI) / 180;
    x += Math.cos(a);
    z += Math.sin(a);
  }
  const l = Math.hypot(x, z);
  // With tracks all round, look from the front.
  [x, z] = l > 0.5 ? [x / l, z / l] : [0, -1];
  const [px, pz, y] = [(t.x - track.center.x) * unit, (t.z - track.center.z) * unit, t.y * unit];
  // Obliquely, so that the engines show their sides
  const [c, s] = [Math.cos(0.5), Math.sin(0.5)];
  return {
    look: [px + x * 9, y + 1.5, pz + z * 9] as const,
    from: [px - (x * c - z * s) * 40, y + 27, pz - (z * c + x * s) * 40] as const,
  };
}
export const crossingsOf = (track: Network, crossings: Result['crossings']) =>
  crossings.map((c) => ({
    at: [r1((c.x - track.center.x) * unit), r1((c.z - track.center.z) * unit)] as const,
    over: c.over,
    under: c.under,
    clear: Math.round(c.clear),
  }));
export { deck };

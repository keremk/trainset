// High Crossing, compiled once. The Bernina landscape is modelled around this
// geometry, so its modules read the lines by name.
import { compile, countPieces, steepestGrade as steepest } from './network.ts';
import { highCrossing, levels, table } from './high-crossing.ts';

export { levels, table };
export type { Part, RailPoint, Route, Run } from './network.ts';

export const network = compile(highCrossing);
export const runs = network.byId;
export const links = Object.fromEntries(highCrossing.lines.map((line) => [line.id, line]));
export const routeNames = Object.fromEntries(highCrossing.routes.map(({ id, name }) => [id, name]));
// The nominal drawing misses its target. Small rotations at the joints close the
// display path only.
export const closure = network.closures.pass;
export const previewYaw = closure.degrees;
const [viaduct] = network.bridges;
export const bridge = { start: viaduct.start, end: viaduct.end };
export const { sample: onLink, route: makeRoute, profile } = network;
export const steepestGrade = () => steepest(network);

// The reference counts the printed plan, before our crossover replaced two straights.
export function inventory(reference = false) {
  const { counts, total } = countPieces(network.runs);
  if (!reference) return { counts, total };
  const kept = network.runs.filter((run) => !['inner', 'outer', 'transfer'].includes(run.id));
  const base = countPieces(kept);
  return {
    counts: { ...base.counts, 24360: (base.counts[24360] ?? 0) + 2 },
    total: base.total + 2,
  };
}

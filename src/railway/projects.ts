import { catalog, isEngine, isVehicle, type ModelId, type VehicleId } from './catalog.ts';
import { initialLayout, type LayoutRules } from './layout.ts';
import { gap, scale } from './line.ts';
import { bernina } from '../project/bernina.ts';
import { falkenried } from '../project/falkenried.ts';
import { kyoto } from '../project/kyoto.ts';
import { lapland } from '../project/lapland.ts';
import { montana } from '../project/montana.ts';
import type { Project } from '../project/format.ts';
import type { Track } from '../track/network.ts';
import { trackOf, unit } from '../track/running.ts';

export interface OpenProject extends Project {
  line: Track;
  rules: LayoutRules;
}
// Work out what the interface asks of every project: its track, and the limits
// for a saved train and scenery.
export function open(project: Project): OpenProject {
  const line = trackOf(project.track);
  return {
    ...project,
    line,
    rules: {
      key: project.save,
      ...line.extent,
      length: line.capacity * unit,
      loop: line.shared === Infinity,
    },
  };
}

// The starters are part of the app, in the order of the start page. Others are added from this browser's storage.
export const starters = { lapland, falkenried, bernina, kyoto, montana };
export const projects: Record<string, OpenProject> = Object.fromEntries(
  Object.entries(starters).map(([id, project]) => [id, open(project)]),
);
export function activeProject(query: URLSearchParams) {
  const id = query.get('layout');
  return id && Object.hasOwn(projects, id) ? id : 'falkenried';
}
const byRules = (rules: LayoutRules) =>
  Object.values(projects).find((project) => project.rules.key === rules.key);
export const firstBuilding = (rules: LayoutRules) => byRules(rules)?.first ?? 'cottage';
// Models of this setting come first, group by group.
export function preference(rules: LayoutRules) {
  const groups = byRules(rules)?.prefer ?? [];
  if (!groups.length) return;
  return (model: ModelId) => {
    const i = groups.findIndex((group) => group.includes(model));
    return i < 0 ? groups.length : i;
  };
}

// Table size in metres.
export function tableSize({ line }: OpenProject) {
  const { x, z } = line.extent;
  return [(2 * x) / scale, (2 * z) / scale] as const;
}
// The first train as far as this page can draw it. Vehicles that come with the scenery are
// known only once it has been built. The track page shows a similar train instead.
export function openingTrain({ service, rules }: OpenProject): VehicleId[] {
  const cars: VehicleId[] = [];
  let length = gap;
  service.forEach((id, i) => {
    const known = Object.hasOwn(catalog, id) && isVehicle(id);
    const car: VehicleId = known && isEngine(id) === !i ? id : i ? (known ? 'coach' : 'regio') : 'electric';
    length += catalog[car].length + gap;
    if (!i || length <= rules.length) cars.push(car);
  });
  return cars;
}
export function startingTrain(id: string) {
  return initialLayout([], openingTrain(projects[id])).train;
}

import { catalog, isEngine, isVehicle, type VehicleId } from './catalog.ts';
import { initialLayout, trainLength, vehicles, type Consist, type LayoutRules, type Rails } from './layout.ts';
import { gap, scale } from './line.ts';
import { drafted, firstOf, makers, ownerSets, ranking } from '../catalog/sets.ts';
import { bernina } from '../project/bernina.ts';
import { falkenried } from '../project/falkenried.ts';
import { kyoto } from '../project/kyoto.ts';
import { lapland } from '../project/lapland.ts';
import { montana } from '../project/montana.ts';
import type { Project } from '../project/format.ts';
import type { Track } from '../track/network.ts';
import { bufferMargin } from '../track/drive.ts';
import { fouling } from '../play/yard.ts';
import { trackOf, unit } from '../track/running.ts';
import { separateLoops } from '../track/network.ts';

export interface OpenProject extends Project {
  line: Track;
  rules: LayoutRules;
}
// Where trains can stand: the routes of the timetable, which share rails, loops of their own, and
// lines that no train passes in Run.
function railsOf(line: Track): Record<string, Rails> {
  const separate = separateLoops(line),
    shared = [...line.routes, ...line.circuits.filter((loop) => !separate.includes(loop))].map(({ id }) => line.route(id)),
    used = new Set([...line.routes, ...line.circuits].flatMap(({ over }) => over)),
    // Beside points nobody can park.
    beside = (at: 'from' | 'to', joint: string) => (line.runs.filter((r) => r.line[at] === joint).length > 1 ? fouling : bufferMargin),
    loop = Math.max(0, ...shared.filter((r) => r.closed).map((r) => r.length)) * unit;
  return Object.fromEntries([
    ...shared.map(({ name, length, closed }) => [name, { length: length * unit, closed, share: 'main', loop }]),
    ...separate.map(({ id }) => {
      const length = line.route(id).length * unit;
      return [id, { length, closed: true, share: id, loop: length }];
    }),
    ...line.runs
      .filter(({ id }) => !used.has(id))
      .map(({ id, length, line: { from, to } }) => [
        'line:' + id,
        { length: Math.max(0, length - beside('from', from) - beside('to', to)) * unit, closed: false, share: 'line:' + id, loop: 0 },
      ]),
  ]);
}
// A copy of a starter goes by the starter's name wherever they share something.
export const originOf = ({ id, from }: Pick<Project, 'id' | 'from'>) => from ?? id;
// Work out what the interface asks of every project: its track, and the limits
// for a saved train and scenery.
export function open(project: Project): OpenProject {
  const line = trackOf(project.track),
    home = originOf(project),
    set = Object.hasOwn(starters, home) ? home : drafted;
  return {
    ...project,
    line,
    rules: {
      key: project.save,
      set,
      home,
      ...line.extent,
      length: line.capacity * unit,
      loop: line.shared === Infinity,
      tracks: railsOf(line),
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
export const firstBuilding = (rules: LayoutRules) => firstOf(rules.set);
export const preference = (rules: LayoutRules) => ranking(rules.set);
// The layout or the maker that a set of models comes from
export const setTitle = (set: string) =>
  set === drafted ? 'This layout' : (projects[set]?.title ?? makers[set]?.title ?? ownerSets.get(set) ?? 'Other layouts');

// Table size in metres.
export function tableSize({ line }: OpenProject) {
  const { x, z } = line.extent;
  return [(2 * x) / scale, (2 * z) / scale] as const;
}
// The first train as far as this page can draw it. The vehicles of an owner's layout are known
// only once its scenery has been built. The track page shows a similar train instead.
export function openingTrain({ service, rules }: OpenProject): VehicleId[] {
  const cars: VehicleId[] = [];
  let length = gap;
  service.forEach((id, i) => {
    const car: VehicleId = Object.hasOwn(catalog, id) && isVehicle(id) ? id : i ? 'regio' : 'electric';
    length += catalog[car].length + gap;
    if (!i || length <= rules.length) cars.push(car);
  });
  // Engines can stand anywhere, but there has to be one.
  if (!cars.some(isEngine)) cars[0] = 'electric';
  return cars;
}
// The trains on loops of their own. A loop without a wish gets a train like the first one.
export function furtherTrains(project: OpenProject): Consist[] {
  const { line } = project;
  return separateLoops(line).map((loop, i) => {
    const wish = project.others?.find((o) => o.loop === loop.id),
      { length } = line.route(loop.id);
    let models = openingTrain({ ...project, service: wish?.service ?? project.service });
    // Leave a good part of the loop free.
    while (models.length > 1 && trainLength(vehicles(models)) > length * unit * 0.7) models = models.slice(0, -1);
    if (!models.some(isEngine)) models[0] = 'electric';
    // They stand on the far side of their loop.
    return { models, stand: { on: loop.id, front: length / 2, facing: (wish?.backwards ?? i % 2 === 0) ? -1 : 1 } };
  });
}
export const startingTrain = (id: string) => vehicles(openingTrain(projects[id]));
// Everything on a table before anybody builds
export const openingLayout = (project: OpenProject, scenery?: Parameters<typeof initialLayout>[0]) =>
  initialLayout(scenery, openingTrain(project), furtherTrains(project));

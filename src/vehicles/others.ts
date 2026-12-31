// Trains besides the first one, for pages that show a layout without driving it, and the visitor in Play
import type * as T from 'three';
import type { OpenProject } from '../railway/projects.ts';
import { openingTrain } from '../railway/projects.ts';
import type { VehicleId } from '../railway/catalog.ts';
import { trainLength, vehicles, type Formation } from '../railway/layout.ts';
import type { Frame } from '../railway/line.ts';
import { lap, type Other } from '../railway/timetable.ts';
import { separateLoops } from '../track/network.ts';
import type { ModelLibrary } from './library.ts';
import { Train } from './train.ts';

// A train that comes for a while and is not part of the layout
export function guestTrain(scene: T.Object3D, library: ModelLibrary, project: OpenProject, service: readonly VehicleId[], room: number) {
  let cars = openingTrain({ ...project, service });
  while (cars.length > 1 && trainLength(vehicles(cars)) > room) cars = cars.slice(0, -1);
  return new Train(scene as T.Scene, library, vehicles(cars));
}

// The trains on loops that the timetable never enters, and those that wait on a siding or in a
// stall. On one loop they all go at the same speed.
export function loopTrains(scene: T.Object3D, library: ModelLibrary, project: OpenProject, trains: readonly Formation[]): Other[] {
  const loops = separateLoops(project.line).map(({ id }) => id);
  return trains.flatMap(({ cars, stand }) => {
    const waits = !!stand?.on.startsWith('line:');
    if (!stand || (!waits && !loops.includes(stand.on))) return [];
    const speed = project.others?.find((o) => o.loop === stand.on)?.speed ?? project.speed;
    return [{ ...lap(project, new Train(scene as T.Scene, library, cars), stand.on, stand, speed), paused: waits }];
  });
}
export const framesOf = (trains: readonly Train[]): Frame[] =>
  trains.length > 1 ? trains.flatMap((train) => train.frames) : trains[0].frames;

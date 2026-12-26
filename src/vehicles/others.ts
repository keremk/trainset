// Further trains, one on each closed loop that the main train never enters. Each has its own
// speed and its own pause. The main train stays the one that Build deals with.
import type * as T from 'three';
import type { OpenProject } from '../railway/projects.ts';
import { openingTrain } from '../railway/projects.ts';
import type { VehicleId } from '../railway/catalog.ts';
import { initialLayout, trainLength } from '../railway/layout.ts';
import type { Frame } from '../railway/line.ts';
import type { Other } from '../railway/timetable.ts';
import { separateLoops, unit } from '../track/network.ts';
import { reversedRoute } from '../play/yard.ts';
import { mm } from '../track/drive.ts';
import { halfEngine, placed } from '../track/running.ts';
import type { ModelLibrary } from './library.ts';
import { Train } from './train.ts';

// A train that Build doesn't know. A tap finds it by its number among all trains.
export function extraTrain(
  scene: T.Object3D,
  library: ModelLibrary,
  project: OpenProject,
  service: readonly VehicleId[],
  room: number,
  number: number,
) {
  let cars = openingTrain({ ...project, service });
  while (cars.length > 1 && trainLength(initialLayout([], cars).train) > room) cars = cars.slice(0, -1);
  const train = new Train(scene as T.Scene, library, initialLayout([], cars).train);
  train.cars.forEach((car, i) => {
    delete car.userData.vehicle;
    car.userData.ride = [number, i];
  });
  return train;
}

export function otherTrains(scene: T.Object3D, library: ModelLibrary, project: OpenProject): Other[] {
  const { line } = project,
    world = placed(line);
  return separateLoops(line).map((loop, i) => {
    const wish = project.others?.find((o) => o.loop === loop.id),
      plan = line.route(loop.id),
      length = plan.length * unit;
    // Leave a good part of the loop free.
    const train = extraTrain(scene, library, project, wish?.service ?? project.service, length * 0.7, i + 1);
    const backwards = wish?.backwards ?? i % 2 === 0,
      route = backwards ? reversedRoute(plan) : plan;
    train.path = (s) => world(route.at((((s * mm) % route.length) + route.length) % route.length));
    return {
      train,
      front: length * 0.5 - halfEngine(train.items),
      length,
      speed: wish?.speed ?? project.speed,
      direction: 1,
      paused: false,
      route,
      plan,
      backwards,
    };
  });
}
export const framesOf = (trains: readonly Train[]): Frame[] =>
  trains.length > 1 ? trains.flatMap((train) => train.frames) : trains[0].frames;

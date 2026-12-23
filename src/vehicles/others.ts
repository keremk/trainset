// Further trains, one on each closed loop that the main train never enters. They set off and
// stop with it. The main train stays the one that Build, the desk and the cameras deal with.
import type * as T from 'three';
import type { OpenProject } from '../railway/projects.ts';
import { openingTrain } from '../railway/projects.ts';
import { initialLayout, trainLength } from '../railway/layout.ts';
import type { Frame, Path } from '../railway/line.ts';
import { separateLoops, unit, type Route } from '../track/network.ts';
import { mm } from '../track/drive.ts';
import { halfEngine, placed } from '../track/running.ts';
import type { ModelLibrary } from './library.ts';
import { Train } from './train.ts';

export interface Other {
  train: Train;
  // Where the front of the train is along its loop, in scene metres
  front: number;
  length: number;
  speed: number;
}
const turned = ({ dx, dz, pitch, ...p }: Frame): Frame => ({ ...p, dx: -dx, dz: -dz, pitch: -(pitch ?? 0) });

export function otherTrains(scene: T.Object3D, library: ModelLibrary, project: OpenProject): Other[] {
  const { line } = project,
    world = placed(line);
  return separateLoops(line).map((loop, i) => {
    const wish = project.others?.find((o) => o.loop === loop.id),
      route: Route = line.route(loop.id),
      length = route.length * unit;
    let cars = openingTrain({ ...project, service: wish?.service ?? project.service });
    // Leave a good part of the loop free.
    while (cars.length > 1 && trainLength(initialLayout([], cars).train) > length * 0.7) cars = cars.slice(0, -1);
    const items = initialLayout([], cars).train;
    const train = new Train(scene as T.Scene, library, items);
    // Only the main train answers to a tap.
    for (const car of train.cars) delete car.userData.vehicle;
    const back = wish?.backwards ?? i % 2 === 0;
    const path: Path = (s) => {
      const at = (((s * mm) % route.length) + route.length) % route.length;
      return back ? turned(world(route.at(route.length - at))) : world(route.at(at));
    };
    train.path = path;
    return { train, front: length * 0.5 - halfEngine(items), length, speed: wish?.speed ?? project.speed };
  });
}
export function runOthers(others: readonly Other[], dt: number, time: number, pace = 1) {
  for (const o of others) {
    o.front = (o.front + (o.speed / 3.6) * pace * dt) % o.length;
    o.train.update(o.front, time, dt);
  }
}
export const framesOf = (train: Train, others: readonly Other[]): Frame[] =>
  others.length ? [...train.frames, ...others.flatMap((o) => o.train.frames)] : train.frames;

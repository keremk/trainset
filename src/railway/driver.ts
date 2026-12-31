// One train as the controls, the cameras and the sound know it, whether it runs to a timetable
// or a player drives it.
import type { Train } from '../vehicles/train.ts';
import type { Route } from '../track/network.ts';
import { catalog } from './catalog.ts';
import { leadOf, type Formation, type Layout, type Vehicle } from './layout.ts';

export interface Driver {
  readonly name: string;
  readonly train: Train;
  // The end of the speed control, and what the driver wants, in km/h
  readonly top: number;
  speed: number;
  direction: number;
  // Stopping a train leaves the others and the scenery alone.
  running: boolean;
  // How fast it really goes, and why it stands
  readonly now: number;
  readonly note: string;
  // Why it can't go at all, in a sentence for whoever tries to start it
  readonly parked?: string;
  // Why nobody can put it at another place on its track
  readonly bound?: string;
  // Whether other trains on its track always go the same way
  readonly together?: boolean;
  // Scene metres along its own path, at the middle of the engine
  readonly distance: number;
  // The rails it is on and its place on them, for the board and for cameras that look ahead
  readonly course: { route: Route; distance: number };
}
// Where its engine is, or its first car
export const headOf = ({ frames, lead }: Train) => frames[Math.max(0, lead)];
// Every train has a color of its own on the board and on its button.
export const trainColors = ['#ffb545', '#5fc7ff', '#ff8fc0', '#a4e36c', '#c9a7ff', '#ffe36e'] as const;
export const trainColor = (i: number) => trainColors[i % trainColors.length];

// What a train is called: after its engine, or as the project says as long as it has the engine
// that the name was written for.
export function trainName(items: readonly Vehicle[], given?: string, engine?: string) {
  const lead = items[leadOf(items)];
  if (!lead) return 'Cars without an engine';
  return given && (!engine || lead.model === engine) ? given : catalog[lead.model].name;
}
// The names of all trains on a table, each of them different
export function trainNames(trains: readonly Formation[], base: Pick<Layout, 'trains'>, given: readonly string[] = []) {
  const taken = new Map<string, number>();
  return trains.map(({ id, cars }) => {
    const i = base.trains.findIndex((t) => t.id === id),
      first = base.trains[i]?.cars,
      name = trainName(cars, given[i], first?.[leadOf(first)]?.model),
      count = (taken.get(name) ?? 0) + 1;
    taken.set(name, count);
    return count > 1 ? name + ' ' + count : name;
  });
}

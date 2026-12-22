import { originalTrain } from './catalog.ts';
import { initialLayout, storageKey, type LayoutRules } from './layout.ts';
import { extent } from '../track/running.ts';
import { approachCapacity } from '../track/drive.ts';
import { board, length, scale } from './line.ts';

export const trackPlans = {
  single: { title: 'Single Loop', bounds: board, capacity: length },
  high: { title: 'High Crossing', bounds: extent, capacity: approachCapacity },
} as const;
type TrackId = keyof typeof trackPlans;

export function tableSize(track: TrackId) {
  const { x, z } = trackPlans[track].bounds;
  return ((2 * x) / scale).toFixed(2) + ' × ' + ((2 * z) / scale).toFixed(2) + ' m';
}

function railway<T extends TrackId>(track: T, key: string) {
  const { bounds, capacity } = trackPlans[track];
  return { track, rules: { key, ...bounds, length: capacity } };
}

// A starter project pairs a track with a setting and a service. None of those
// choices are stored in the list of track pieces. Keep Falkenried saves intact.
export const projects = {
  falkenried: {
    title: 'Falkenried',
    ...railway('single', storageKey),
    landscape: 'meadow',
    description: 'Ride a steam train past a village station, through a meadow and over a river.',
    place: 'Bavaria',
    era: 'Steam era',
    service: originalTrain,
  },
  bernina: {
    title: 'Bernina Pass',
    ...railway('high', 'layoutyard.bernina.v1'),
    landscape: 'alps',
    description:
      'Ride the Bernina Express past a ski run and alpine chalets. Cross the viaduct and try the station crossover.',
    place: 'Swiss Alps',
    era: 'Modern',
    service: ['allegra', 'allegraCentre', 'allegraTail', 'berninaFirst', 'berninaSecond'],
  },
} as const;
export type ProjectId = keyof typeof projects;
export function activeProject(query: URLSearchParams): ProjectId {
  const id = query.get('layout');
  return id && Object.hasOwn(projects, id) ? (id as ProjectId) : 'falkenried';
}
export function alpine(rules: LayoutRules) {
  return (
    Object.values(projects).find((project) => project.rules.key === rules.key)?.landscape === 'alps'
  );
}
export function firstBuilding(rules: LayoutRules) {
  return alpine(rules) ? 'chalet' : 'cottage';
}
export function startingTrain(id: ProjectId) {
  return initialLayout([], projects[id].service).train;
}

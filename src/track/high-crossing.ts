// High Crossing, the track of Bernina Pass. See docs/plans/high-crossing.md for sources,
// assumptions and unresolved fit.
import type { PiecePlan, Step } from '../project/format.ts';

const through = (at: string): Step => ({ at, path: 'through' });
const branch = (at: string): Step => ({ at, path: 'branch' });
const back = (step: Step): Step => ({ ...(step as { at: string; path: 'through' }), back: true });

export const levels = { low: 34, middle: 66, west: 98, high: 130 };
export const table = { left: -485, right: 1715, back: -1565, front: 45, elbow: 515, inset: -405 };

// The two extra station points use the 360 × 77.5 mm crossover pattern. Its
// endpoints are specified as a pair. The ideal drawing arc differs slightly
// from the individual catalog numbers (see the fit notes).
const crossover = [
  (360 ** 2 + 77.5 ** 2) / (4 * 77.5),
  -(2 * Math.atan(77.5 / 360)) / (Math.PI / 180),
] as const;
const viaduct = { from: { piece: 6 }, to: { piece: 11 } };
// Both station tracks come down to the west turnout side by side.
const descent = [
  { from: -1200, to: -280, rise: [levels.high, levels.west], ease: 120 },
] as const;

export const highCrossing: PiecePlan = {
  system: 'maerklin-c',
  title: 'High Crossing',
  summary: 'Two station tracks, two sidings',
  outline: [
    [table.left, table.back],
    [table.right, table.back],
    [table.right, table.inset],
    [table.elbow, table.inset],
    [table.elbow, table.front],
    [table.left, table.front],
  ],
  level: levels.high,
  joints: { west: [0, 0, 0], east: [1534.1, -1157.5, 90] },
  turnouts: {
    west: { sku: 24672 },
    east: { sku: 24672 },
    yard: { sku: 24612 },
    fan: { sku: 24611 },
    xEast: { sku: 24611, drawn: crossover },
    xWest: { sku: 24611, drawn: crossover },
  },
  lines: [
    {
      id: 'pass',
      from: 'west',
      to: 'east',
      pieces: [
        -24115, -24130, -24130, 24130, 24130, 24115, 24188, 24094, 24071, 24071, 24188, -24130, -24130,
        -24130, 24064, -24130, -24130, -24130, -24115, -24107, 24172, 24071, 24077, 24172, 24236, 24236,
        24236, 24130, 24130, 24130, 24130, 24130, 24130, 24130, 24130, 24115, -24130, -24130, -24115,
        -24107, 24064, 24236, 24064, 24130, 24130, 24130, 24130,
      ],
      ramps: [
        { from: 0, to: viaduct.from, rise: [levels.west, levels.middle], ease: 140 },
        { from: viaduct.to, to: 2490, rise: [levels.middle, levels.low], ease: 130 },
        { from: 4460, to: 7280, rise: [levels.low, levels.high], ease: 180 },
      ],
      name: [
        [1555, 'Viaduct approach'],
        [4460, 'Lower line'],
        [null, 'Ridge'],
      ],
      places: [
        [viaduct.from, 'West bend'],
        [viaduct.to, 'Viaduct'],
        [2490, 'East bend'],
        [4460, 'Lower line'],
        [7100, 'Ridge line'],
        [null, 'Station approach'],
      ],
    },
    {
      id: 'arrival',
      from: 'east',
      to: 'yard',
      pieces: [branch('east'), 24130, 24130],
      name: 'Station line',
      places: [[null, 'Station approach']],
      sleepers: { wide: [142, 0] },
    },
    {
      id: 'station',
      from: 'yard',
      to: 'xEast',
      pieces: [through('yard'), 24077, 24188],
      name: 'Station line',
      places: [[null, 'Station line']],
      sleepers: { wide: [142, 0] },
    },
    {
      id: 'bypass',
      from: 'east',
      to: 'outerEntry',
      pieces: [through('east'), 24130, 24130, 24077, 24188, 24188],
      name: 'Passing loop',
      lift: 0.055,
      sleepers: { skip: [130, 0] },
    },
    {
      id: 'inner',
      from: 'xEast',
      to: 'innerExit',
      pieces: [through('xEast'), 24172],
      name: 'Station line',
      sleepers: { wide: [142, 0] },
    },
    {
      id: 'outer',
      from: 'outerEntry',
      to: 'xWest',
      pieces: [24172, back(through('xWest'))],
      name: 'Passing loop',
      sleepers: { wide: [0, 142] },
    },
    {
      id: 'transfer',
      from: 'xEast',
      to: 'xWest',
      pieces: [branch('xEast'), back(branch('xWest'))],
      name: 'Crossover',
      lift: 0.07,
      sleepers: { skip: [130, 130] },
    },
    {
      id: 'innerBend',
      from: 'innerExit',
      to: 'west',
      pieces: [
        24360, -24207, -24230, -24230, -24215, -24207, -24130, -24130, back(through('west')),
      ],
      ramps: descent,
      name: 'Station line',
      sleepers: { wide: [0, 142] },
    },
    {
      id: 'outerBend',
      from: 'xWest',
      to: 'west',
      pieces: [24360, -24107, -24130, -24130, -24115, -24107, -24130, -24130, back(branch('west'))],
      ramps: descent,
      name: 'Passing loop',
      places: [[null, 'Passing loop']],
      lift: 0.055,
      sleepers: { skip: [0, 130] },
    },
    {
      id: 'throat',
      from: 'yard',
      to: 'fan',
      pieces: [branch('yard')],
      name: 'Station line',
      lift: 0.075,
      sleepers: { skip: [120, 0] },
    },
    {
      id: 'short',
      from: 'fan',
      to: 'shortStop',
      pieces: [branch('fan'), 24188, 24188, 24977],
      name: 'Short siding',
      lift: 0.03,
      sleepers: { wide: [142, 0] },
    },
    {
      id: 'high',
      from: 'fan',
      to: 'highStop',
      pieces: [through('fan'), 24236, 24236, 24188, 24077, 24977],
      name: 'High siding',
      sleepers: { skip: [120, 0] },
    },
  ],
  routes: [
    { id: 'station', name: 'Station line', over: ['pass', 'arrival', 'station', 'inner', 'innerBend'] },
    { id: 'bypass', name: 'Passing loop', over: ['pass', 'bypass', 'outer', 'outerBend'] },
    {
      id: 'transfer',
      name: 'Crossover',
      over: ['pass', 'arrival', 'station', 'transfer', 'outerBend'],
    },
    { id: 'high', name: 'High siding', over: ['pass', 'arrival', 'throat', 'high'] },
    { id: 'short', name: 'Short siding', over: ['pass', 'arrival', 'throat', 'short'] },
  ],
  bridges: [{ line: 'pass', ...viaduct, bays: 7 }],
  start: 1518,
};

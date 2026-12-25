// Falkenried: a steam branch line through a Bavarian village.
import { format, type Project } from './format.ts';
import { originalTrain } from '../railway/catalog.ts';
import { storageKey } from '../railway/layout.ts';
import { singleLoop } from '../track/running.ts';

export const falkenried: Project = {
  format,
  id: 'falkenried',
  revision: 1,
  title: 'Falkenried',
  description: 'Ride a steam train past a village station, through a meadow and over a river.',
  place: 'Bavaria',
  era: 'Steam era',
  // The first release saved under this name. Keep those layouts intact.
  save: storageKey,
  track: singleLoop,
  service: originalTrain,
  speed: 20,
  signals: 'arms',
  visitor: { service: ['branch', 'coach', 'coach'], speed: 18 },
  names: ['Goods train', 'Branch train'],
  ambience: 'meadow',
  prefer: [],
  first: 'cottage',
  theme: {
    body: '#1d3f2c',
    band: '#1d3f2c',
    lining: '#e2b94f',
    letter: '#f6e6b8',
    soft: '#c4d2bd',
    sel: '#f2ca5c',
    'sel-on': '#17301f',
    panel: '#152c1d',
    well: '#0d2015',
    raise: '#28503a',
    edge: '#f6e6b82e',
    ink: '#f3ecd6',
    mute: '#adc0ab',
    act: '#f2ca5c',
    on: '#17301f',
    tint: '#f2ca5c',
    rim: '#08130c',
    floor: '#2c4934',
    'case-1': '#8aa58c',
    'case-2': '#557660',
    'case-3': '#36573f',
  },
  bench: [0x3a5943, 0x2f4b37],
  look: {
    light: {
      sun: [103, 83, 45],
      shadow: [80, 70, 282],
      day: {
        sun: [0xffdfaf, 4.42],
        fill: [0xd9e4ff, 0xcf986c, 0.715],
        side: [0xffebd5, 1.268],
        reflections: 0.561,
        fog: [0xeac292, 0.00157],
        exposure: 1.069,
      },
      dusk: {
        sun: [0x9eaedf, 0.872],
        fill: [0x9cadfc, 0x776278, 0.683],
        side: [0xffc88e, 0.34],
        reflections: 0.167,
        fog: [0x364059, 0.0032],
        exposure: 1.79,
      },
    },
    lampHeight: [4.47, 28.37],
    shade: {
      size: [195, 124],
      shape: [45, 40, 422, 240],
    },
    cameras: {
      shots: [
        {
          id: 'platform',
          name: 'Station',
          target: [3.2, 2.52, 31.72],
          from: [-11.49, 3.04, 29.28],
          train: { label: 'Place train at station', at: 31 },
        },
        {
          id: 'bridge',
          name: 'Bridge',
          target: [-29.26, 0.527, 32.11],
          from: [-40.2, 6.32, 54.46],
          train: { label: 'Place train on bridge', at: 67 },
        },
      ],
      table: { fit: [66, 92], target: [0, 1, 0], from: [0, 0.96, 0.31] },
      floor: 0.185,
      ceiling: 25,
    },
  },
  scene: { kind: 'meadow' },
};

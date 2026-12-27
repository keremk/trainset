// What the catalog says about a model that is written as a file, such as src/kyoto/models/pagoda.js.
// The box measures the finished shape and passes on what the file says about itself. An owner's
// layout has files from outside, so nothing in here is trusted.
import { engineSound, type EngineSound } from '../project/sounds.ts';
import { readType } from './types.ts';

// The top of the rails above the table, in full-size metres
export const railTop = 0.6;

// What the box says about a model file
export interface ModelInfo {
  kind: 'building' | 'person' | 'locomotive' | 'wagon';
  // What sort of building, person or vehicle: see types.ts
  type?: string;
  name: string;
  about: string;
  // The color that changes in the finish editor, and the other painted parts
  color: number;
  // Darker and lighter versions of the main color, which change with it
  shades?: number[];
  paints: { name: string; colors: number[] }[];
  // Width and depth on the ground, in metres
  size: [number, number];
  number: string;
  // Vehicles only
  length: number;
  pivots: number;
  axles: number;
  axleSpan: number;
  wheel: number;
  gear: boolean;
  cab: [number, number, number, number];
  headlight: number;
  // Where steam comes out: forward and up
  chimney?: [number, number];
  sound?: EngineSound;
}
export type Facts = Pick<ModelInfo, 'kind' | 'name' | 'about' | 'color' | 'paints'> & Partial<ModelInfo>;
export type Slot = 'body' | 'roof' | 'trim' | 'base';
// The places of a model's "paints", in their order
export const slots = ['roof', 'trim', 'base'] as const;
export interface Listed {
  // The entry in the catalog, in the form of the models that are built in
  entry: Record<string, unknown> & { kind: string; type: string; name: string; color: number; description: string };
  // What the finish editor can paint
  parts: { id: Slot; label: string; color: number; sources: number[] }[];
  // Width and depth of a building or a person on the ground
  size?: [number, number];
  // What a vehicle runs on, unless it brings its own wheels
  wheels?: { on: 'trucks' | 'axles' | 'own'; wheelbase: number; wheelRadius: number; truckSpan: number };
}

const kinds = { building: 'Buildings', person: 'People', locomotive: 'Locomotives', wagon: 'Wagons' } as const;
const inRange = (v: unknown, least: number, most: number, otherwise: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(most, Math.max(least, v)) : otherwise;
// Names and texts end up in the page's markup, so they get printers' quotes and no brackets.
export const safe = (v: unknown, most: number, otherwise = '') =>
  typeof v === 'string' && v.trim()
    ? v.replace(/['`]/g, '’').replace(/"/g, '”').replace(/&(?=[#a-z])/gi, '& ').replace(/[<>\u0000-\u001f]/g, ' ').trim().slice(0, most)
    : otherwise;
const shade = (v: unknown, otherwise = 0x808080) =>
  Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 0xffffff ? (v as number) : otherwise;

function partsOf(info: Facts): Listed['parts'] {
  const color = shade(info.color);
  const more = (Array.isArray(info.paints) ? info.paints : []).slice(0, 3).map((p, i) => {
    const sources = (Array.isArray(p?.colors) ? p.colors : []).slice(0, 12).map((c) => shade(c));
    return { id: slots[i], label: safe(p?.name, 24, 'Color ' + (i + 2)), color: sources[0] ?? 0x808080, sources: sources.length ? sources : [0x808080] };
  });
  return [{ id: 'body', label: 'Main color', color, sources: [color, ...(Array.isArray(info.shades) ? info.shades : []).slice(0, 11).map((c) => shade(c))] }, ...more];
}

export const validName = /^[a-z][a-z\d-]{0,39}$/;
export function describe(name: string, info: Facts, about = 'Made for this layout'): Listed {
  if (!validName.test(name) || !Object.hasOwn(kinds, info?.kind)) throw Error('The scenery has a bad model.');
  const entry: Listed['entry'] = {
    kind: kinds[info.kind],
    type: readType(kinds[info.kind], info.type, info.sound ?? (Array.isArray(info.chimney) ? 'steam' : undefined)),
    name: safe(info.name, 40, name),
    color: shade(info.color),
    description: safe(info.about, 120, safe(about, 120)),
  };
  const parts = partsOf(info);
  if (info.kind === 'building' || info.kind === 'person') {
    const [w, d] = Array.isArray(info.size) ? info.size : [];
    return { entry, parts, size: [inRange(w, 0.4, 120, 8), inRange(d, 0.4, 120, 8)] };
  }
  const length = inRange(info.length, 4, 32, 12);
  const wheels = {
    on: info.gear === false ? 'own' : info.axles === 2 ? 'axles' : 'trucks',
    wheelbase: inRange(info.pivots, 1.6, length, length * 0.6),
    wheelRadius: inRange(info.wheel, 0.2, 1.2, 0.46),
    truckSpan: inRange(info.axleSpan, 1.2, 4, 2.3),
  } as const;
  Object.assign(entry, {
    number: safe(info.number, 12),
    length,
    wheelbase: wheels.wheelbase,
    wheelRadius: wheels.wheelRadius,
  });
  if (info.axles !== 2) entry.truckSpan = wheels.truckSpan;
  if (info.kind === 'locomotive') {
    const [forward, up, across, turn] = Array.isArray(info.cab) ? info.cab : [];
    entry.cab = [
      inRange(forward, -16, 16, length / 2),
      // The author measures from the rail and to the right, as for everything on the model.
      inRange(up, 1, 6, 3.3) + railTop,
      -inRange(across, -2, 2, 0),
      inRange(turn, -Math.PI, Math.PI, 0),
    ];
    entry.headlight = inRange(info.headlight, -16, 16, length / 2);
    if (Array.isArray(info.chimney)) entry.chimney = [inRange(info.chimney[0], -16, 16, 3), inRange(info.chimney[1], 2, 6, 4.4)];
    entry.sound = engineSound(info.sound) ?? ('chimney' in entry ? 'steam' : 'electric');
  }
  return { entry, parts, wheels };
}

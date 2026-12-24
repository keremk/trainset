// Add the models of a made layout to the app's catalog. From then on the train strip, the
// catalog, the workbench and placement treat them like the ones that are built in.
import * as T from 'three';
import type { ModelInfo, Pack } from '../box/wire.ts';
import {
  buildingShelf,
  catalog,
  modelIds,
  peopleShelf,
  type ModelId,
  type SceneryId,
} from '../railway/catalog.ts';
import { guestParts, type Part } from '../railway/finish.ts';
import { railTop } from '../railway/line.ts';
import type { OpenProject } from '../railway/projects.ts';
import { engineSound } from '../project/sounds.ts';
import { Batch, signs } from '../render/kit.ts';
import { blued, casting } from '../vehicles/finishes.ts';
import { driven, guests } from '../vehicles/library.ts';
import { trucks } from '../vehicles/swiss-gear.ts';
import { sizes } from '../world/plots.ts';
import { village } from '../world/village.ts';
import type { Unpacked } from './unpack.ts';

const kinds = { building: 'Buildings', person: 'People', locomotive: 'Locomotives', wagon: 'Wagons' } as const;
const inRange = (v: unknown, least: number, most: number, otherwise: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(most, Math.max(least, v)) : otherwise;
// Names and texts end up in the page's markup, so they get printers' quotes and no brackets.
const safe = (v: unknown, most: number, otherwise = '') =>
  typeof v === 'string' && v.trim()
    ? v.replace(/['`]/g, '’').replace(/"/g, '”').replace(/&(?=[#a-z])/gi, '& ').replace(/[<>\u0000-\u001f]/g, ' ').trim().slice(0, most)
    : otherwise;
const shade = (v: unknown, otherwise = 0x808080) =>
  Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 0xffffff ? (v as number) : otherwise;

// Two wheelsets in a plain frame
function twoAxles(root: T.Group, span: number, r: number) {
  const b = new Batch();
  for (const s of [-1, 1]) {
    b.box(0x292a2b, [0, r + 0.42, s * 0.98], [span + 1.5, 0.2, 0.12], casting);
    for (const f of [-1, 1]) {
      const x = (f * span) / 2;
      b.box(0x2c2d2e, [x, r + 0.05, s * 1.0], [0.34, 0.66, 0.16], casting);
      b.cyl(0x474745, [x, r, s * 1.1], 0.17, 0.12, 'z', casting, 14);
      for (let i = 0; i < 4; i++)
        b.box(0x1d1e1f, [x, r + 0.26 + i * 0.045, s * 1.05], [1.15 - i * 0.24, 0.036, 0.1], casting);
    }
  }
  b.build(root, 'Frame');
  for (const f of [-1, 1]) {
    const w = new Batch();
    w.cyl(0x26272a, [0, 0, 0], 0.08, 1.93, 'z', blued, 10);
    for (const s of [-1, 1]) {
      w.cyl(0x9ca5a5, [0, 0, 0.775 * s], r, 0.138, 'z', blued, 28);
      w.cyl(0x6a6f72, [0, 0, 0.703 * s], r + 0.032, 0.031, 'z', blued, 28);
      w.cyl(0x4b4745, [0, 0, 0.86 * s], r * 0.8, 0.03, 'z', blued, 24);
      for (let j = 0; j < 6; j++)
        w.box(0x2a2a2b, [0, 0, 0.88 * s], [r * 1.5, 0.05, 0.03], blued, [0, 0, (j * Math.PI) / 6]);
    }
    const axle = w.build(root, 'Wheelset');
    axle.position.set((f * span) / 2, r, 0);
    axle.userData.axle = true;
  }
}

function paintsOf(info: ModelInfo): Part[] {
  const color = shade(info.color);
  const slots = ['roof', 'trim', 'base'] as const;
  const more = (Array.isArray(info.paints) ? info.paints : []).slice(0, 3).map((p, i): Part => {
    const sources = (Array.isArray(p.colors) ? p.colors : []).slice(0, 12).map((c) => shade(c));
    return { id: slots[i], label: safe(p.name, 24, 'Color ' + (i + 2)), color: sources[0] ?? 0x808080, sources: sources.length ? sources : [0x808080] };
  });
  return [{ id: 'body', label: 'Main color', color, sources: [color] }, ...more];
}

export function register(models: Pack['models'], bodies: Map<string, Unpacked>, project: OpenProject) {
  const added: ModelId[] = [];
  const stop = project.scene.kind === 'made' ? project.scene.places.find((p) => p.kind === 'station') : undefined;
  signs.station = safe(stop?.name ?? project.title, 24, 'STATION').toUpperCase();
  for (const [name, { info }] of Object.entries(models)) {
    if (!/^[a-z][a-z\d-]{0,39}$/.test(name) || !Object.hasOwn(kinds, info.kind)) throw Error('The scenery has a bad model.');
    const id = ('made/' + name) as ModelId,
      body = bodies.get(name)!,
      vehicle = info.kind === 'locomotive' || info.kind === 'wagon';
    const entry: Record<string, unknown> = {
      kind: kinds[info.kind],
      name: safe(info.name, 40, name),
      color: shade(info.color),
      description: safe(info.about, 120, 'Made for ' + safe(project.title, 60)),
    };
    if (vehicle) {
      const length = inRange(info.length, 4, 32, 12),
        gear = {
          wheelbase: inRange(info.pivots, 1.6, length, length * 0.6),
          wheelRadius: inRange(info.wheel, 0.2, 1.2, 0.46),
          truckSpan: inRange(info.axleSpan, 1.2, 4, 2.3),
        };
      Object.assign(entry, {
        number: safe(info.number, 12),
        length,
        wheelbase: gear.wheelbase,
        wheelRadius: gear.wheelRadius,
      });
      if (info.axles !== 2) entry.truckSpan = gear.truckSpan;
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
        if (Array.isArray(info.chimney))
          entry.chimney = [inRange(info.chimney[0], -16, 16, 3), inRange(info.chimney[1], 2, 6, 4.4)];
        entry.sound = engineSound(info.sound) ?? ('chimney' in entry ? 'steam' : 'electric');
      }
      const own = info.gear === false,
        rigid = info.axles === 2;
      guests.set(id, {
        build(root) {
          if (!own) {
            if (rigid) twoAxles(root, gear.wheelbase, gear.wheelRadius);
            else trucks(root, gear);
          }
          root.add(...body.root.children.map((mesh) => mesh.clone()));
          driven(root)?.(0);
        },
        ...(own || rigid ? {} : { gear }),
      });
    } else {
      const [w, d] = Array.isArray(info.size) ? info.size : [];
      sizes[id as SceneryId] = [inRange(w, 0.4, 120, 8), inRange(d, 0.4, 120, 8)];
      Object.assign(village, { [id]: () => body.root });
      (info.kind === 'person' ? peopleShelf : buildingShelf).push(id as SceneryId);
    }
    Object.assign(catalog, { [id]: entry });
    guestParts.set(id, paintsOf(info));
    modelIds.push(id);
    added.push(id);
  }
  // This layout's own models come first in the catalog and on the shelf.
  project.prefer = [added, ...project.prefer];
  project.first = (added.find((id) => catalog[id].kind === 'Buildings') as SceneryId) ?? project.first;
}

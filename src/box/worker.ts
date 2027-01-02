import './shim.ts';
import * as T from 'three';
import { random } from '../math.ts';
import { engineSound } from '../project/sounds.ts';
import { readTrack, type TrackView } from './track.ts';
import { Kit, LandscapeKit, type Sizes } from './kit.ts';
import { sharedFinishes } from './finishes.ts';
import { night, time, trains, wind } from './dress.ts';
import { poses, rows, type Motion } from '../motion/motions.ts';
import { Modules, SceneryError } from './modules.ts';
import { broken, tidy, weigh, wire, type Live, type ModelInfo, type Order, type Outcome, type Pack, type Wired } from './wire.ts';

let send: (outcome: Outcome, transfer: Transferable[]) => void;

// Keep what the author prints. It goes back with the result of a check.
const printed: string[] = [];
for (const level of ['log', 'info', 'warn', 'error'] as const) {
  console[level] = (...parts: unknown[]) => {
    if (printed.length >= 20) return;
    const text = parts
      .map((p) => {
        if (typeof p === 'string') return p;
        try {
          return JSON.stringify(p) ?? String(p);
        } catch {
          return String(p);
        }
      })
      .join(' ');
    printed.push((level === 'log' || level === 'info' ? '' : level + ': ') + text.slice(0, 400));
  };
}

const kinds = ['building', 'person', 'locomotive', 'wagon'] as const;
const number = (v: unknown, least: number, most: number, otherwise: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(most, Math.max(least, v)) : otherwise;
const words = (v: unknown, most: number, otherwise: string) =>
  typeof v === 'string' && v.trim() ? v.trim().replace(/\s+/g, ' ').slice(0, most) : otherwise;
const paint = new T.Color();
const color = (v: unknown, otherwise: number) => {
  if (typeof v !== 'number' && typeof v !== 'string') return otherwise;
  return paint.set(v as T.ColorRepresentation).getHex();
};

function describe(raw: unknown, file: string, root: T.Object3D): ModelInfo {
  if (!raw || typeof raw !== 'object')
    throw new SceneryError('Export "info", for example: export const info = { kind: "building", name: "Tea house", color: 0xe8dcc0 }', file);
  const o = raw as Record<string, unknown>,
    kind = kinds.find((k) => k === o.kind);
  if (!kind) throw new SceneryError('info.kind must be one of: ' + kinds.join(', '), file);
  // The space on the ground. Eaves above head height can reach over it.
  let w = 0,
    d = 0,
    front = 0;
  const p = new T.Vector3();
  const matrix = new T.Matrix4();
  root.updateMatrixWorld(true);
  root.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh)) return;
    const at = (mesh.geometry as T.BufferGeometry).getAttribute('position');
    const copies = mesh instanceof T.InstancedMesh ? mesh.count : 1;
    for (let c = 0; c < copies; c++) {
      matrix.copy(mesh.matrixWorld);
      if (mesh instanceof T.InstancedMesh) {
        const own = new T.Matrix4();
        mesh.getMatrixAt(c, own);
        matrix.multiply(own);
      }
      for (let i = 0; i < at.count; i++) {
        p.fromBufferAttribute(at, i).applyMatrix4(matrix);
        front = Math.max(front, Math.abs(p.x));
        if (p.y > 2.05 || p.y < -0.05) continue;
        w = Math.max(w, Math.abs(p.x));
        d = Math.max(d, Math.abs(p.z));
      }
    }
  });
  const vehicle = kind === 'locomotive' || kind === 'wagon';
  // A minimum plot lets a builder leave room for moving arms or doors.
  // It can never make a model smaller than what was actually drawn.
  if (o.footprint !== undefined) {
    const min = o.footprint;
    if (!Array.isArray(min) || min.length !== 2 || !min.every((n) => Number.isFinite(n) && n > 0 && n <= 120))
      throw new SceneryError('info.footprint needs [width, depth] in metres, both positive and at most 120.', file);
    w = Math.max(w, min[0] / 2);
    d = Math.max(d, min[1] / 2);
  }
  const length = number(o.length, 4, 32, Math.max(4, Math.min(32, front * 2)));
  const axles = o.axles === 2 ? 2 : 4;
  const wheel = number(o.wheel, 0.2, 1.2, 0.46);
  const cab = Array.isArray(o.cab) ? o.cab : [];
  return {
    kind,
    ...(typeof o.type === 'string' ? { type: words(o.type, 20, '') } : {}),
    name: words(o.name, 40, file.replace(/^models\/|\.js$/g, '')),
    about: words(o.about, 120, ''),
    color: color(o.color, 0xd8cdb8),
    ...(Array.isArray(o.shades) ? { shades: o.shades.slice(0, 11).map((c) => color(c, 0x808080)) } : {}),
    paints: (Array.isArray(o.paints) ? o.paints : [])
      .slice(0, 3)
      .map((entry: { name?: unknown; color?: unknown; colors?: unknown }, i) => ({
        name: words(entry?.name, 24, 'Color ' + (i + 2)),
        colors: (Array.isArray(entry?.colors) ? entry.colors : [entry?.color]).slice(0, 12).map((c) => color(c, 0x808080)),
      })),
    size: [Math.min(120, Math.max(0.4, w * 2)), Math.min(120, Math.max(0.4, d * 2))],
    number: words(o.number, 20, ''),
    length: vehicle ? length : 0,
    pivots: number(o.pivots, 1.6, length, axles === 2 ? length * 0.52 : length * 0.66),
    axles,
    axleSpan: number(o.axleSpan, 1.2, 4, 2.3),
    wheel,
    gear: o.gear !== false,
    cab: [
      number(cab[0], -16, 16, length / 2 - 0.4),
      number(cab[1], 1, 6, 3.3),
      number(cab[2], -2, 2, 0),
      number(cab[3], -Math.PI, Math.PI, 0),
    ],
    headlight: number(o.headlight, -16, 16, length / 2 - 0.1),
    sound: engineSound(o.sound),
    ...(kind === 'locomotive' && Array.isArray(o.chimney)
      ? { chimney: [number(o.chimney[0], -16, 16, 3), number(o.chimney[1], 2, 6, 4.4)] as [number, number] }
      : {}),
  };
}

// Points on each moving part, close enough together that a train can't slip between them
function corners(g: T.BufferGeometry) {
  const at = g.getAttribute('position'),
    mover = g.getAttribute('mover'),
    index = g.index;
  const parts = new Map<number, Map<string, T.Vector3>>();
  const [a, b, c] = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  for (let i = 0; i + 2 < (index?.count ?? at.count); i += 3) {
    const [u, v, w] = [0, 1, 2].map((k) => (index ? index.getX(i + k) : i + k)),
      part = Math.round(mover.getX(u));
    let known = parts.get(part);
    if (!known) parts.set(part, (known = new Map()));
    if (known.size > 500) continue;
    a.fromBufferAttribute(at, u);
    b.fromBufferAttribute(at, v);
    c.fromBufferAttribute(at, w);
    const steps = Math.min(30, Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / 0.8)));
    for (let s = 0; s <= steps; s++)
      for (let t = 0; t <= steps - s; t++) {
        const q = new T.Vector3().addScaledVector(a, 1 - (s + t) / steps).addScaledVector(b, s / steps).addScaledVector(c, t / steps);
        known.set([q.x, q.y, q.z].map((n) => Math.round(n * 4)).join(), q);
      }
  }
  return new Map([...parts].map(([k, list]) => [k, [...list.values()]]));
}

// The space of a train, checked against everything that the author built
function clearance(root: T.Object3D, view: TrackView) {
  const reach = 2.4,
    { x: w, z: d } = view.half;
  // One square metre at a time, to skip nearly everything at once
  const nx = Math.ceil(w * 2) + 2,
    nz = Math.ceil(d * 2) + 2;
  const mask = new Uint8Array(nx * nz);
  for (const line of view.lines)
    for (let s = 0; s <= line.length; s += 0.5) {
      const p = line.at(s);
      for (let i = -3; i <= 3; i++)
        for (let j = -3; j <= 3; j++) {
          const a = Math.floor(p.x + w) + i,
            b = Math.floor(p.z + d) + j;
          if (a >= 0 && b >= 0 && a < nx && b < nz) mask[b * nx + a] = 1;
        }
    }
  for (const { x, z, pit } of view.turntables)
    for (let a = Math.max(0, Math.floor(x - pit + w)); a <= Math.min(nx - 1, x + pit + w); a++)
      for (let b = Math.max(0, Math.floor(z - pit + d)); b <= Math.min(nz - 1, z + pit + d); b++) mask[b * nx + a] = 1;
  const hits = new Map<string, { x: number; z: number; distance: number; up: number; count: number; table?: string }>();
  const test = (name: string, x: number, y: number, z: number) => {
    const a = Math.floor(x + w),
      b = Math.floor(z + d);
    if (a < 0 || b < 0 || a >= nx || b >= nz || !mask[b * nx + a]) return;
    view.around(x, z, reach, (dot, distance) => {
      const up = y - dot.y;
      if (up < 0.22 || up > 4.9) return;
      // Distance across the track, not to the nearest sample along it
      const across = Math.abs((x - dot.x) * dot.dz - (z - dot.z) * dot.dx);
      if (distance ** 2 - across ** 2 > 0.36 || across > (up < 1.35 ? 1.7 : 1.9)) return;
      const hit = hits.get(name);
      if (!hit) hits.set(name, { x, z, distance: across, up, count: 1, ...(dot.run < 0 ? { table: dot.line } : {}) });
      else {
        hit.count++;
        if (across < hit.distance) Object.assign(hit, { x, z, distance: across, up });
      }
    });
  };
  const p = [new T.Vector3(), new T.Vector3(), new T.Vector3()],
    m = new T.Matrix4(),
    own = new T.Matrix4(),
    box = new T.Box3();
  root.updateMatrixWorld(true);
  root.traverseVisible((o) => {
    if (!(o instanceof T.Mesh) || o.userData.safe) return;
    const g: T.BufferGeometry = o.geometry,
      at = g.getAttribute('position'),
      index = g.index,
      n = index?.count ?? at.count;
    const name = o.name || o.parent?.name || 'Unnamed mesh';
    if (['Sculpted terrain', 'Tunnel lining', 'Tunnel mouths', 'Road', 'Level crossing', 'Overhead line', 'Grass'].includes(name)) return;
    if (!g.boundingBox) g.computeBoundingBox();
    const many = o instanceof T.InstancedMesh ? o.count : 1;
    if (g.userData.motions && g.getAttribute('mover')) {
      // Try every place that the moving parts reach, with and without a train nearby.
      const parts = corners(g),
        copies = Array.from({ length: many }, (_, c) => {
          const full = o.matrixWorld.clone();
          if (o instanceof T.InstancedMesh) {
            o.getMatrixAt(c, own);
            full.multiply(own);
          }
          return full;
        }).filter((full) => !(o instanceof T.InstancedMesh) || (view.near(full.elements[12], full.elements[14], 30)?.distance ?? 40) < 30);
      const still = parts.get(-1) ?? [];
      parts.delete(-1);
      for (const full of copies)
        for (const q of still) {
          p[0].copy(q).applyMatrix4(full);
          test(name, p[0].x, p[0].y, p[0].z);
        }
      if (copies.length)
        poses(g.userData.motions as Motion[], (out) => {
          for (const full of copies)
            for (const [k, list] of parts) {
              const q = k * rows;
              if (!out[q] && !out[q + 1] && !out[q + 2]) continue;
              for (const { x, y, z } of list) {
                p[0].set(
                  out[q] * x + out[q + 1] * y + out[q + 2] * z + out[q + 3],
                  out[q + 4] * x + out[q + 5] * y + out[q + 6] * z + out[q + 7],
                  out[q + 8] * x + out[q + 9] * y + out[q + 10] * z + out[q + 11],
                ).applyMatrix4(full);
                test(name, p[0].x, p[0].y, p[0].z);
              }
            }
        }, parts.keys());
      return;
    }
    for (let c = 0; c < many; c++) {
      m.copy(o.matrixWorld);
      if (o instanceof T.InstancedMesh) {
        o.getMatrixAt(c, own);
        m.multiply(own);
        box.copy(g.boundingBox!).applyMatrix4(m);
        const near = view.near((box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2, 40);
        if (!near || near.distance > reach + Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2) continue;
      }
      for (let i = 0; i + 2 < n; i += 3) {
        for (let k = 0; k < 3; k++) p[k].fromBufferAttribute(at, index ? index.getX(i + k) : i + k).applyMatrix4(m);
        const [a, b, e] = p;
        const size = Math.max(a.distanceTo(b), b.distanceTo(e), e.distanceTo(a)),
          steps = Math.min(60, Math.max(1, Math.ceil(size / 0.8)));
        for (let u = 0; u <= steps; u++)
          for (let v = 0; v <= steps - u; v++) {
            const s = u / steps,
              t = v / steps,
              r = 1 - s - t;
            test(name, a.x * r + b.x * s + e.x * t, a.y * r + b.y * s + e.y * t, a.z * r + b.z * s + e.z * t);
          }
      }
    }
  });
  const round = (v: number) => Math.round(v * 10) / 10;
  return [...hits]
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 12)
    .map(
      ([name, h]) =>
        h.table !== undefined
          ? '"' + name + '" is in the way of the bridge of turntable "' + h.table + '" at x ' + round(h.x) + ', z ' + round(h.z) + '. Keep its whole pit free. kit.rails({ turntable: … }) styles the pit and the bridge.'
          :
        '"' + name + '" is in the way of trains at x ' + round(h.x) + ', z ' + round(h.z) + ': ' + round(h.distance) +
        ' m from the middle of the track and ' + round(h.up) + ' m above the rail. Keep 1.9 m free on both sides, up to 4.9 m.',
    );
}

function sure(root: T.Object3D, file: string) {
  const name = broken(root);
  if (name !== undefined)
    throw new SceneryError('"' + name + '" has a position or size that is not a number. Look for a missing value or a division by zero.', file);
}

async function build({ plan, places, files, unchecked }: Order): Promise<{ pack: Pack; transfers: Set<ArrayBuffer> }> {
  const start = performance.now();
  // The same scenery every time
  Math.random = random(20_061);
  const modules = new Modules(files);
  const live: Live = { time, night, wind, trains, shared: sharedFinishes };
  const transfers = new Set<ArrayBuffer>(),
    notes = new Set<string>();
  const run = async (file: string, kit: Kit) => {
    const module = await modules.load(file);
    if (typeof module.default !== 'function')
      throw new SceneryError('Export a function: export default function (kit) { … }', file);
    try {
      const result: unknown = await module.default(kit);
      if (result instanceof T.Object3D && result !== kit.root && !result.parent) kit.root.add(result);
    } catch (e) {
      throw modules.explain(e, file);
    }
    return module;
  };

  const models: Pack['models'] = {},
    sizes: Sizes = new Map();
  for (const file of Object.keys(files).filter((name) => name.startsWith('models/')).sort()) {
    const name = file.slice(7, -3),
      kit = new Kit();
    const module = await run(file, kit);
    kit.settle();
    sure(kit.root, file);
    const info = describe(module.info, file, kit.root);
    if (kit.moves && info.kind !== 'locomotive' && info.kind !== 'wagon')
      notes.add(name + ': kit.moving works in vehicles only. Let a mill or a flag move with b.move.');
    for (const note of kit.notes) notes.add(name + ': ' + note);
    const body = wire(tidy(kit.root), live, transfers, notes, kit.drifts);
    if (!body.meshes.length) throw new SceneryError('This model is empty. Draw into kit.batch() or use kit.add().', file);
    models[name] = { info, body };
    sizes.set(name, info);
  }

  const view = readTrack(plan, places),
    kit = new LandscapeKit(view, sizes);
  const problems: string[] = [];
  let scene: Wired = { geometries: [], textures: [], materials: [], meshes: [], rigs: [], drifts: [] };
  if (files['landscape.js']) {
    await run('landscape.js', kit);
    try {
      kit.complete();
    } catch (e) {
      throw modules.explain(e, 'landscape.js');
    }
    sure(kit.root, 'landscape.js');
    if (!unchecked) problems.push(...kit.inspect(), ...clearance(kit.root, view));
    for (const note of kit.notes) notes.add(note);
    scene = wire(tidy(kit.root), live, transfers, notes, kit.drifts);
  }
  const land = kit.surveyed;
  const used = Object.entries(models);
  const { parts, ...drawn } = weigh(
    scene,
    used.map(([name, { body }]) => ({ name, body, copies: kit.placed.filter((p) => p.model === 'made/' + name).length })),
  );
  // Where the most can be saved
  const most = (key: 'calls' | 'triangles', least: number, show: (n: number) => string) =>
    parts
      .filter((w) => w[key] >= least)
      .sort((a, b) => b[key] - a[key])
      .slice(0, 8)
      .map((w) => w.name + ' ' + show(w[key]))
      .join(', ');
  const calls = most('calls', 12, String),
    shapes = most('triangles', 40_000, (n) => (n / 1e6).toFixed(2));
  if (calls) notes.add('Most draw calls: ' + calls + '.');
  if (shapes) notes.add('Most triangles, in millions: ' + shapes + '.');
  const heights = land.heights.slice();
  transfers.add(heights.buffer);
  return {
    transfers,
    pack: {
      scene,
      models,
      placed: kit.placed,
      ...(kit.made ? { ground: { cell: land.cell, columns: land.columns, rows: land.rows, heights, lowest: land.lowest } } : {}),
      decks: kit.decks,
      fixtures: kit.fixtures,
      trunks: kit.trunks,
      water: kit.pools,
      roads: kit.roads,
      lamps: kit.lamps,
      track: kit.style,
      report: {
        notes: [...printed, ...notes].slice(0, 40),
        problems: problems.slice(0, 30),
        milliseconds: Math.round(performance.now() - start),
        pace: pace(),
        drawn,
      },
    },
  };
}

// Milliseconds for a fixed amount of work, to tell a slow computer from slow scenery
function pace() {
  const start = performance.now(),
    list = new Float32Array(65_536);
  for (let i = 0, a = 0; i < 2e6; i++) {
    a = (a * 31 + i) % 1_000_003;
    list[i & 65_535] += Math.sin(a);
  }
  return performance.now() - start;
}

// The page sends one order, with a port for the answer.
self.onmessage = (e: MessageEvent<Order>) => {
  self.onmessage = null;
  const [port] = e.ports;
  send = port.postMessage.bind(port);
  port.postMessage({ pace: pace() });
  build(e.data).then(
    ({ pack, transfers }) => send({ pack }, [...transfers]),
    (error: unknown) => {
      const { message, file, line } = error instanceof SceneryError ? error : new SceneryError(String(error));
      send({ error: message, ...(file ? { file } : {}), ...(line ? { line } : {}), notes: printed }, []);
    },
  );
};

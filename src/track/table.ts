import * as T from 'three';
import { Batch, Surface, texture, type V } from '../render/kit.ts';
import { random } from '../math.ts';
import { pebbles, masonry } from '../world/materials.ts';
import { bridge, onLink, runs, table, type Part, type RailPoint, type Run } from './plan.ts';

import { oval, ovalTable } from './running.ts';
const vertex = (p: RailPoint, offset = 0, height = 0): V => [
  p.x - Math.sin(p.yaw) * offset,
  p.y + height,
  p.z + Math.cos(p.yaw) * offset,
];
const frame = (p: RailPoint) =>
  new T.Quaternion().setFromEuler(new T.Euler(0, -p.yaw, Math.atan(p.grade), 'YXZ'));

function board(scene: T.Object3D, single: boolean, scenery: boolean) {
  const { left, right, back, front, elbow, inset } = table;
  const outline = new T.Shape();
  outline.moveTo(single ? ovalTable.left : left, -(single ? ovalTable.back : back));
  for (const [x, z] of single
    ? [
        [ovalTable.right, ovalTable.back],
        [ovalTable.right, ovalTable.front],
        [ovalTable.left, ovalTable.front],
      ]
    : [
        [right, back],
        [right, inset],
        [elbow, inset],
        [elbow, front],
        [left, front],
      ])
    outline.lineTo(x, -z);
  outline.closePath();
  function slab(top: number, depth: number, color: number, topMaterial?: T.Material) {
    const geometry = new T.ExtrudeGeometry(outline, { depth, bevelEnabled: false });
    const side = new T.MeshStandardMaterial({ color });
    const o = new T.Mesh(geometry, [topMaterial || side, side]);
    o.rotation.x = -Math.PI / 2;
    o.position.y = top - depth;
    o.castShadow = o.receiveShadow = true;
    scene.add(o);
  }
  if (scenery) {
    // Deeper, stained fascia goes down to the work surface in scenic mode.
    slab(0, 5, 0x966347);
    slab(-5, 3.8, 0x513328);
    slab(-8.8, 36.75, 0x6a4532);
    slab(-45.55, 9.76, 0x3e291d);
    return;
  }
  const rnd = random(54);
  const veneer = texture(2048, 1024, (c) => {
    c.fillStyle = '#e0b581';
    c.fillRect(0, 0, 2048, 1024);
    for (let i = 0; i < 14500; i++) {
      const start = rnd() * 2600 - 550,
        y = rnd() * 1024,
        len = 75 + rnd() * 500;
      c.strokeStyle = rnd() < 0.6 ? 'rgba(107,52,16,.061)' : 'rgba(255,244,197,.112)';
      c.lineWidth = rnd() * 1.3 + 0.2;
      c.beginPath();
      for (let j = 0; j <= 12; j++) {
        const x = start + (j * len) / 12;
        c.lineTo(x, y + 5 * Math.sin(x / 240 + y / 43) + 1.8 * Math.cos(x / 108 - y / 61));
      }
      c.stroke();
    }
  });
  veneer.repeat.set(1 / 2300, 1 / 1650);
  veneer.offset.set(0.217, 0.015);
  const wood = new T.MeshStandardMaterial({ map: veneer, roughness: 0.82 });
  slab(0, 5, 0xd0a46e, wood);
  for (let i = 0; i < 5; i++) slab(-5 - 4.5 * i, 4.5, i % 2 ? 0xdaa664 : 0x9b6b45);
  slab(-27.5, 11, 0x54382a);
  const floor = new T.Mesh(new T.PlaneGeometry(20000, 20000), new T.ShadowMaterial({ opacity: 0.21 }));
  floor.position.y = -43;
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
}

// Sweep an open cross-section along a route. The surfaces are shared by all
// services, including those that use only one exit of a turnout.
function sweep(points: RailPoint[], strip: number[][], material: T.Material, lift: number) {
  const g = new Surface(),
    n = strip.length;
  let length = 0;
  points.forEach((p, i) => {
    if (i) length += Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z);
    strip.forEach(([lateral, height, tint = 1], j) => {
      g.points.push(...vertex(p, lateral, height + lift));
      g.uv.push(length / 56, lateral / 56);
      g.tints.push(tint, tint, tint);
      const k = i * n + j;
      if (i && j) g.indexes.push(k - n - 1, k - n, k, k - n - 1, k, k - 1);
    });
  });
  return new T.Mesh(g.data(), material);
}

function viaduct(b: Batch, scenery: boolean) {
  const ashlar = scenery ? masonry(17, 14, 832) : undefined;
  if (ashlar) {
    // Use the same stone course height for the arch, the piers and the
    // parapets. Batch has already placed them in board millimetres.
    ashlar.bumpScale = 0.046;
    ashlar.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
     vec2 facing=abs(normal.z)>.6?position.xy:vec2(position.z,position.y);
     vMapUv=facing*vec2(.0096,.0227);
     vBumpMapUv=vMapUv;`,
      );
    };
  }
  const position = onLink(runs.pass, bridge.start);
  const length = bridge.end - bridge.start;
  const h = position.y - 17.5,
    count = 7,
    bay = length / count;
  b.stamp([position.x, 0, position.z], -position.yaw, [1, 1, 1], () => {
    const span = new T.Shape();
    const r = bay / 2 - 7;
    span.moveTo(0, h);
    span.lineTo(bay, h);
    span.lineTo(bay, 0);
    span.lineTo(bay - 7, 0);
    span.absarc(bay / 2, 4, r, 0, Math.PI, false);
    span.lineTo(7, 0);
    span.lineTo(0, 0);
    span.closePath();
    const arch = new T.ExtrudeGeometry(span, { depth: 44, bevelEnabled: false, curveSegments: 20 });
    for (let i = 0; i < count; i++) {
      const x = bay * i;
      b.add(arch, scenery ? 0xdfdce0 : 0x887563, [x, 0, -22], [1, 1, 1], ashlar);
      for (let j = 0; j <= 20; j++) {
        const angle = ((j + 0.5) * Math.PI) / 21;
        const center = r + 2.1;
        b.box(
          j % 2 ? 0xcbb8a4 : 0xb7a28d,
          [x + bay / 2 + Math.cos(angle) * center, 4 + Math.sin(angle) * center, 0],
          [j === 10 ? 6.6 : 4.7, 5.5, 45.4],
          undefined,
          [0, 0, angle],
        );
      }
    }
    for (let i = 0; i <= count; i++) {
      b.box(0x736458, [i * bay, 2, 0], [19, 4, 50]);
      b.box(scenery ? 0xfcfaff : 0xad9d89, [i * bay, 26, 0], [9, 44, 46], ashlar);
      b.box(0xd0bfa5, [i * bay, h - 4, 0], [14, 4, 49]);
    }
    for (const k of [-1, 1]) {
      const z = k * 26;
      b.box(scenery ? 0xe1e1ea : 0x746556, [length / 2, h + 4, z], [length, 10, 4], ashlar);
      if (scenery) {
        b.box(0xe4edf8, [length / 2, h + 10.72, z], [length, 1.14, 4.963]);
        for (let i = 0; i < 42; i++) {
          b.box(0xc3bbc0, [((i + 0.5) * length) / 42, h - 1.6, z - k * 2], [2.06, 5.1, 5.036]);
        }
      }
      b.box(0xc9ae8b, [length / 2, h + 9.5, z], [length, 1.5, 5]);
      for (let j = 0; j <= 42; j++) b.box(0x373f36, [(j * length) / 42, h + 15, z], [0.9, 11, 1]);
      for (const y of [14, 20]) b.box(0x313d34, [length / 2, h + y, z], [length, 1.2, 1.2]);
    }
  });
}

function stop(b: Batch, run: Run) {
  const p = onLink(run, run.length - 19);
  b.stamp(vertex(p), -p.yaw, [1, 1, 1], () => {
    for (const k of [-1, 1]) {
      const z = k * 9;
      b.rod(0x292d28, [-19, -2, z], [-3, 10, z], 1.4);
      b.rod(0x292d28, [6, -2, z], [-3, 10, z], 1.4);
      b.cyl(0x302a20, [-7, 11, z], 2.4, 3.5, 'x');
    }
    b.box(0x9b2b1d, [-3, 11, 0], [3, 6, 30]);
    for (const z of [-11, -4, 4, 11]) b.box(0xffedc3, [-4.56, 11, z], [0.2, 6, 3]);
    b.box(0x32342f, [-2, 17, 0], [1, 7, 7]);
    b.box(0xfde5b1, [-2.7, 17, 0], [0.6, 2, 6]);
  });
}

export function buildTable(scene: T.Object3D, single = false, scenery = false) {
  board(scene, single, scenery);
  const sampleAt = single ? (_: Run, s: number) => oval.at(s) : onLink;
  const b = new Batch(),
    ballast = pebbles(),
    rnd = random(204);
  const deck = new T.MeshStandardMaterial({ color: scenery ? 0x766c61 : 0xd4a365, vertexColors: true });
  const rail = new T.MeshStandardMaterial({
    roughness: 0.309,
    metalness: 0.69,
    color: 0xf8eede,
    vertexColors: true,
  });
  const paint = new T.MeshBasicMaterial({ color: 0xffaf21, toneMapped: false });
  const ribbons = new Map<Run, T.Mesh>();
  const targets: T.Mesh[] = [];
  const picking = new T.MeshBasicMaterial({ side: T.DoubleSide });
  const loop: Run = {
    ...runs.pass,
    length: oval.length,
    parts: Array.from({ length: 32 }, (_, i) => ({
      ...runs.pass.parts[0],
      id: 'loop-' + i,
      s: (oval.length * i) / 32,
      length: oval.length / 32,
    })),
  };
  const all = single ? [loop] : Object.values(runs);
  const sample = (run: Run, step: number) => {
    const n = Math.ceil(run.length / step);
    return Array.from({ length: n + 1 }, (_, i) => sampleAt(run, (run.length * i) / n));
  };
  const tracks = all.flatMap((run) => sample(run, 10));
  const feet: V[] = [];
  function trestle(p: RailPoint) {
    const h = p.y - 17.8;
    if (feet.some(([x, , z]) => Math.hypot(x - p.x, z - p.z) < 54)) return;
    if (tracks.some((q) => p.y > q.y + 24 && Math.hypot(p.x - q.x, p.z - q.z) < 58)) return;
    feet.push(vertex(p));
    b.stamp([p.x, 0, p.z], -p.yaw, [1, 1, 1], () => {
      if (scenery) {
        b.box(0x736b64, [0, h / 2, 0], [16, h, 35]);
        b.box(0x938980, [0, h - 4, 0], [24, 8, 49]);
        b.box(0x6a645f, [0, 3, 0], [26, 6, 47]);
        return;
      }
      b.box(0x675648, [0, 2.5, 0], [28, 5, 42]);
      b.box(0x907451, [0, h / 2, 0], [15, h, 27]);
      b.box(0x5d4b37, [0, h - 3.5, 0], [21, 7, 48]);
      for (const k of [-1, 1]) {
        b.box(0xc8a36e, [0, h / 2, k * 14], [12, h - 6, 2]);
        b.cyl(0x8c8167, [k * 10, 5, 0], 1.8, 1.6, 'y', undefined, 6);
      }
    });
  }

  for (const run of all) {
    const points = sample(run, 4);
    // Keep an unrendered picking surface per path. The longitudinal UV
    // gives a distance even when the same path passes under itself.
    if (!scenery) {
      const target = sweep(
        points,
        [
          [-26, 0],
          [26, 0],
        ],
        picking,
        0,
      );
      target.userData.run = run;
      targets.push(target);
    }
    const lift = {
      pass: 0,
      arrival: 0,
      bypass: 0.055,
      station: 0,
      throat: 0.075,
      transfer: 0.07,
      inner: 0,
      outer: 0,
      innerBend: 0,
      outerBend: 0.055,
      short: 0.03,
      high: 0,
    }[run.id];
    const strip = (section: number[][], material: T.Material, casts = false) => {
      const m = sweep(points, section, material, lift);
      m.castShadow = casts;
      m.receiveShadow = true;
      scene.add(m);
    };
    strip(
      [
        [27, -18, 0.5],
        [-27, -18, 0.5],
        [-27, -15, 0.85],
        [-27, -13, 0.55],
        [-27, -10],
        [27, -10],
        [27, -13, 0.55],
        [27, -15, 0.85],
        [27, -18, 0.5],
      ],
      deck,
      true,
    );
    strip(
      [
        [-20, -9.9, 0.42],
        [-14.8, -4.7, 1.15],
        [0, -4.7, 0.8],
        [14.8, -4.7, 1.15],
        [20, -9.9, 0.42],
      ],
      ballast,
    );
    for (const k of [-1, 1]) {
      const z = k * 8.9;
      strip(
        [
          [z - 1, -3, 0.13],
          [z - 0.36, -2.6, 0.16],
          [z - 0.36, -0.75, 0.21],
          [z - 0.68, -0.56, 0.61],
          [z - 0.63, 0],
          [z + 0.63, 0],
          [z + 0.68, -0.56, 0.61],
          [z + 0.36, -0.75, 0.21],
          [z + 0.36, -2.6, 0.16],
          [z + 1, -3, 0.13],
        ],
        rail,
      );
    }
    const n = Math.round(run.length / 7.6);
    for (let i = 0; i < n; i++) {
      const s = ((i + 0.5) * run.length) / n;
      if ((run.id === 'bypass' || run.id === 'transfer') && s < 130) continue;
      if ((run.id === 'outerBend' || run.id === 'transfer') && run.length - s < 130) continue;
      if ((run.id === 'high' || run.id === 'throat') && s < 120) continue;
      const p = sampleAt(run, s);
      const q = frame(p);
      const frog =
        (s < 142 && ['arrival', 'station', 'short', 'inner'].includes(run.id)) ||
        (run.length - s < 142 && ['innerBend', 'outer'].includes(run.id));
      b.box(
        rnd() < 0.6 ? 0x513a2b : 0x453123,
        vertex(p, 0, -3.84 + lift),
        [2.85, 2.06, frog ? 38 : 28.5],
        undefined,
        q,
      );
      for (const k of [-1, 1])
        b.box(0x463d31, vertex(p, k * 8.9, -2.8 + lift), [2.53, 0.75, 4.4], undefined, q);
    }
    const count = Math.ceil(run.length / 188);
    for (let j = 0; j <= count; j++) {
      const s = (j * run.length) / count;
      if (!single && run.id === 'pass' && s > bridge.start - 20 && s < bridge.end + 20) continue;
      trestle(sampleAt(run, s));
    }
    if (run.id === 'high' || run.id === 'short') stop(b, run);
    if (!scenery) {
      const ribbon = sweep(
        points,
        [
          [-6.1, 0.9],
          [6.1, 0.9],
        ],
        paint,
        0,
      );
      ribbon.visible = false;
      ribbons.set(run, ribbon);
      scene.add(ribbon);
    }
  }
  if (!single) viaduct(b, scenery);
  b.build(scene, 'Raised track and supports');
  function trace(selected: Run[], show: boolean) {
    for (const [run, mesh] of ribbons) mesh.visible = show && (single || selected.includes(run));
  }
  const marker = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshBasicMaterial({
      color: 0x008589,
      transparent: true,
      opacity: 0.63,
      depthTest: false,
      depthWrite: false,
    }),
  );
  marker.visible = false;
  marker.renderOrder = 20;
  scene.add(marker);
  const ray = new T.Raycaster();
  function pick(camera: T.Camera, point: T.Vector2) {
    ray.setFromCamera(point, camera);
    const hits: { run: Run; part: Part; s: number; y: number }[] = [];
    for (const hit of ray.intersectObjects(targets, false)) {
      const run: Run = hit.object.userData.run;
      const s = hit.uv!.x * 56;
      const part =
        run.parts.find((item) => item.s + item.length >= s) ?? run.parts[run.parts.length - 1];
      const y = sampleAt(run, s).y;
      if (hits.some((h) => h.part.id === part.id || Math.abs(h.y - y) < 30)) continue;
      hits.push({ run, part, s, y });
    }
    return hits;
  }
  function mark(hit?: ReturnType<typeof pick>[number]) {
    marker.visible = !!hit;
    if (!hit) return;
    const { run, part } = hit;
    const points = Array.from({ length: 42 }, (_, i) => sampleAt(run, part.s + (i * part.length) / 41));
    marker.geometry.dispose();
    marker.geometry = sweep(
      points,
      [
        [-21, 1],
        [21, 1],
      ],
      picking,
      0,
    ).geometry;
  }
  return { trace, pick, mark };
}

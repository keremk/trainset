import { soldier } from './people.js';
import { PI, ONE, O, sandbags } from './shapes.js';
import { skins, rubble, house } from './ruin.js';
import { sherman, panzer } from './armour.js';
import { gmc, jeep, halftrack, opel } from './trucks.js';
import { shellburst, tracers, tent, net, bunker, hedgehog, wireFence, burntTree, flag } from './battle.js';
import { waterTower } from './depot.js';
import { fighter, flights } from './flight.js';
import { LANES, PEOPLE, RUNNERS } from './forces.js';

export function front(kit, map) {
  people(kit);
  works(kit);
  moving(kit);
  fire(kit);
  camp(kit);
  streets(kit, map);
  countryside(kit, map);
  plants(kit, map);
}

function people(kit) {
  for (const [m, x, z, turn, up] of PEOPLE) kit.put(m, up ? { x, z, turn, y: kit.y(x, z) + up } : { x, z, turn });
  for (const [m, pts, speed, men] of RUNNERS) {
    const path = kit.path(pts, 2.4);
    for (const [right, start] of men) kit.put(m, { walk: { path, right }, speed, start });
  }
}

// ---- Bunker, barricade, wire and tank traps ----
function works(kit) {
  const b = kit.batch('Front line'), f = kit.finish, S = skins(kit, { soot: 0.5, seed: 9 });
  b.stamp([103, kit.y(100, -9) + 0.35, -9], 0, () => bunker(kit, b));
  // Log barricade with a gap for vehicles
  const y = kit.y(96, 13.6) + 0.06;
  for (const [z1, z2] of [[9.5, 11.7], [15.5, 18.2]]) {
    for (const z of [z1 + 0.25, z2 - 0.25]) for (const x of [95.6, 96.6]) b.box(0x4a3a30, [x, y + 1.1, z], [0.18, 2.5, 0.18], f.metal);
    for (let i = 0; i < 5; i++) b.rod([0x5b4a37, 0x4d3e2e, 0x66543e][i % 3], [96.1, y + 0.24 + i * 0.44, z1 - 0.2], [96.1, y + 0.24 + i * 0.44, z2 + 0.2], 0.22, S.wood, 9);
  }
  b.stamp([95.4, y, 0], 0, () => sandbags(kit, b, [[-1.2, 18.9], [-0.9, 21.2]], 4, 3));
  b.stamp([100.8, kit.y(100.8, 20.4), 20.4], PI / 2, () => { sandbags(kit, b, [[-2.4, -0.8], [-1.9, 1.4], [-0.7, 2.6]], 3, 4); sandbags(kit, b, [[0.7, 2.6], [1.9, 1.4], [2.4, -0.8]], 3, 6); });
  b.stamp([90.6, kit.y(90.6, -9), -9], PI / 2, () => { sandbags(kit, b, [[-2.4, -0.8], [-1.9, 1.4], [-0.7, 2.6]], 3, 4); sandbags(kit, b, [[0.7, 2.6], [1.9, 1.4], [2.4, -0.8]], 3, 6); });
  // Station: bags on the platform. Second line: bags behind the railway bank
  for (const [x, z, w] of [[24.6, 63.95, 2.6], [48.4, 63.95, 4.6], [57, 61.6, 3.4], [74, 60.4, 4.6], [84, 60.8, 2.4]]) b.stamp([x, kit.y(x, z), z], 0, () => sandbags(kit, b, [[-w / 2, 0], [w / 2, 0]], 3, x));
  // Defenders under the station roof, between the bags and the wall
  for (const [x, z, turn, o] of [[23.8, 62.2, 0.1, { pose: 'kneel', fire: true }], [25.6, 62.2, -0.1, { pose: 'kneel', fire: true }], [46.6, 62.1, 0.2, { pose: 'kneel', weapon: 'mg', fire: true }], [48.6, 62.7, 0.1, { pose: 'kneel', weapon: 'none' }], [50.2, 62.2, 0.2, { pose: 'kneel', fire: true }], [35.4, 61.6, 0.6, { pose: 'point', weapon: 'none', cap: true }], [31, 61.4, 1.4, { pose: 'carry', weapon: 'smg' }]])
    b.stamp([x, 3.4, z], turn, () => soldier(kit, b, { side: 'de', start: x * 0.183, ...o }));
  // Tipped cart, furniture and stones as a second barricade beside the square
  const q = 2.88;
  b.stamp([54.4, q, 17.4], 0.2, () => {
    b.box(0x5e4a33, [0, 1, 0], [0.12, 1.5, 3.2], f.boards, [0, 0, 0.18]);
    for (const z of [-1.1, 1.1]) { b.ring(0x4d3b29, [-0.3, 0.9, z], 0.55, 0.06, 'x', S.wood); b.ring(0x4d3b29, [0.3, 0.55, z * 0.5], 0.5, 0.06, 'z', S.wood); }
    b.box(0x6b4a30, [0.6, 0.55, 1.2], [1.1, 1.1, 0.6], f.boards, [0.2, 0.4, 0]); b.box(0x54382a, [0.8, 0.4, -1.1], [0.7, 0.8, 1.2], f.boards, [0, 0.7, 0.3]);
    b.rod(0x4d3b29, [-1.4, 0.1, -1.6], [0.9, 1.7, -0.2], 0.08, S.wood, 6);
  });
  // Yellow town sign, full of holes
  const sy = kit.y(105.5, 19);
  b.stamp([105.5, sy, 19], [0, 0, 0.09], () => {
    for (const z of [-0.75, 0.75]) b.cyl(0x55524a, [0, 1.1, z], 0.05, 2.4, 'y', f.satin, 8);
    b.box(0xb98f2c, [0, 1.85, 0], [0.05, 0.95, 2.1], f.satin);
    kit.sign(b, 'Falkenried', [0.04, 1.95, 0], [1.9, 0.46], { ink: '#17150f', back: 'none', turn: PI / 2 });
    kit.sign(b, 'Oberbayern', [0.04, 1.6, 0], [1.2, 0.2], { ink: '#17150f', back: 'none', turn: PI / 2 });
    for (const [h, z] of [[2.1, 0.8], [1.6, -0.75], [1.95, -0.3]]) b.cyl(0x201c16, [0.03, h, z], 0.05, 0.02, 'x', f.matte, 8);
  });
  const spot = (x, z, turn, seed) => ({ x, z, y: kit.y(x, z), turn, seed });
  const traps = [], wire = [], r = kit.random(12);
  for (let z = -34; z < 56; z += 3.1) {
    if (z > 3 && z < 21) continue;
    if (Math.abs(z + 9) < 5.5) continue;
    traps.push(spot(104 + (r() - 0.5) * 1.6, z, r() * 6));
    if (r() > 0.45) traps.push(spot(106.4 + (r() - 0.5) * 1.2, z + 1.5, r() * 6));
  }
  for (const [x, z] of [[99.4, 10.6], [100.2, 17.6], [99, 14.6], [79, 9.6], [80.6, 18.6], [33, 45], [39.4, 46]]) traps.push(spot(x, z, r() * 6));
  kit.repeat('Tank traps', traps, (k) => hedgehog(kit, k));
  for (const x0 of [101.6, 110]) for (let z = -36; z < 57; z += 3) {
    if (z > 1 && z < 24) continue;
    if (x0 < 105 && Math.abs(z + 9) < 7) continue;
    if (x0 > 105 && (Math.abs(z + 9) < 6 || Math.abs(z - 29.6) < 6 || Math.abs(z - 46.5) < 5 || Math.abs(z + 27) < 5 || r() < 0.3)) continue;
    wire.push(spot(x0 + Math.sin(z * 0.2) * 1.2 - (x0 > 105 ? 2.4 : 0), z, PI / 2 + Math.cos(z * 0.2) * 0.25));
  }
  for (let x = 38; x < 104; x += 3) if (Math.abs(x - 63) > 4 && Math.abs(x - 88) > 4 && r() > 0.35) wire.push(spot(x, 69.6, 0.05));
  kit.repeat('Barbed wire', wire, (k) => wireFence(kit, k));
}

// ---- Everything that drives or flies ----
function moving(kit) {
  const b = kit.batch('On the move');
  const lift = (x, z) => {
    const deck = x > 20 && x < 53.2 && z > -2.6 && z < 21.6 ? 2.9 : -9, bridge = x > -77 && x < -37 && Math.abs(z - 1) < 4 ? 2.94 : -9;
    return Math.max(kit.foot(x, z) + 0.012, deck, bridge);
  };
  // Sample a smooth road, including its deck. Read the slope over roughly a
  // wheelbase so that a rut under a single wheel doesn't tip the whole truck.
  const dense = (pts, closed = false) => kit.path(pts, 2, closed).points.map(({ x, z, dx, dz }) =>
    [x, (2 * lift(x, z) + lift(x + dx, z + dz) + lift(x - dx, z - dz)) / 4, z]);
  const nose = (draw) => () => b.stamp(O, -PI / 2, draw);
  for (const [i, [kind, pts, wait, start]] of LANES.entries()) {
    const draw = kind === 'sherman' ? sherman : panzer;
    const path = dense(pts), speed = 1.5;
    const drive = path.slice(1).reduce((time, [x, y, z], i) =>
      time + Math.hypot(x - path[i][0], y - path[i][1], z - path[i][2]) / speed, 0);
    // Pause on reaching cover, settle the turret, fire, then pull back.
    const seconds = drive + wait, timing = { seconds, start: ((start - 1) * drive - wait * 0.38) / seconds };
    b.move({ does: 'travel', tag: kind + '-' + (i + 1), path, speed, ends: 'back', reverse: true, tilt: true, look: 2.2, ease: true, wait, start },
      nose(() => draw(kit, b, { fire: true, moving: true, timing })));
  }
  // US convoy on the road along the front: up on one side, back on the other
  const go = [[190, 83.1], [150, 85.4], [100, 80.4], [60, 83.4], [20, 80.4], [6, 80.8]], back = [[6, 86], [20, 83.8], [60, 86.8], [100, 83.8], [150, 88.7], [190, 87]];
  const loop = dense([...go, [1.8, 81.8], [0.6, 83.4], [1.8, 85.2], ...back, [194, 86.2], [195.4, 84.6], [194, 83]], true);
  [[() => jeep(kit, b, { moving: true }), 0], [() => gmc(kit, b, { cargo: 'troops', moving: true }), 0.032], [() => gmc(kit, b, { moving: true }), 0.064], [() => halftrack(kit, b, { moving: true }), 0.096], [() => gmc(kit, b, { cargo: 'troops', moving: true }), 0.5], [() => jeep(kit, b, { moving: true }), 0.53]].forEach(([draw, start]) =>
    b.move({ does: 'travel', path: loop, closed: true, speed: 5, start, tilt: true, look: 1.5 }, nose(draw)));
  // Deliveries use both lanes of the bridge. Roll through the open part
  // of the square and loop round the turnout before the level crossing.
  const deliveries = dense([
    [-74, 2.2], [-55, 2.2], [-39, 2.25], [-25, 7.1], [-8, 13.25], [6, 14.85], [18, 14.7],
    [28, 14.2], [35.65, 14.02], [38.35, 12.96], [39.45, 10.32], [38.35, 7.68], [35.65, 6.58],
    [32.95, 7.68], [30.18, 10.62], [25.6, 12.83], [19, 12.98], [6, 12.95], [-1.4, 12.65],
    [-7, 11.84], [-14.5, 10.66], [-23.8, 5.34], [-38, -0.18], [-55, -0.2], [-74, -0.2],
    [-82.5, 1.24], [-87.7, 0.41], [-90.36, -2.52], [-90.2, -6.79], [-87, -9.69],
    [-83.2, -9], [-81.84, -5.71], [-82.79, -1.68], [-81.94, 1.24], [-79.47, 2.57],
  ], true);
  b.move({ does: 'travel', path: deliveries, closed: true, speed: 4, tilt: true, look: 1.8 }, nose(() => opel(kit, b, { cargo: 'load', moving: true })));
  for (const { motion, ...paint } of flights()) b.move(motion, () => fighter(kit, b, paint));
}

function fire(kit) {
  const y = (x, z) => kit.y(x, z);
  [[107, -20.6, 11, 0, 1], [104.6, 41.5, 13, 5, 0.9], [131, 6.4, 17, 9, 0.8], [74, 66.1 - 11.6, 19, 3, 0.7], [134, -27, 15, 12, 1], [-17, 34, 23, 14, 0.8]].forEach(([x, z, every, start, size], i) => shellburst(kit, [x, y(x, z), z], { every, start, size, seed: i + 1 }));
  shellburst(kit, [-52.4, -0.7, 16], { every: 16, start: 7, water: true, seed: 8 });
  shellburst(kit, [-64.6, -0.7, -24], { every: 21, start: 2, water: true, seed: 9 });
  const b = kit.batch('Tracers');
  const us = 0xff5a34, de = 0xffc46a;
  tracers(kit, b, [
    [[107, 4.4, -10.5], [142, 5, -16], de], [[107, 4.4, -7.4], [140, 5, 3], de], [[103.4, 3.8, 6.4], [141, 5.4, 14], de], [[99.4, 3.4, 32], [138, 5.2, 34], de],
    [[125.4, 4.6, 18.3], [96, 5.4, 22], us], [[116, 4.6, 38.4], [96, 4.4, 37], us], [[109.6, 4.4, -27], [94, 4.2, -20], us], [[135.6, 6.2, -1], [102, 4.2, -8], us],
  ]);
  for (const [x, h, z] of [[77, 7, 3], [47, 7, 25.6], [4.5, 7, 44], [-12, 7, -20.5], [-9.6, 7, -61.8], [112.5, 6, 23], [124, 6, -18.5]]) kit.lamp([x, h, z], { color: 0xffa050 });
}

// ---- US rear: tents, guns under nets, command post with a flag ----
function camp(kit) {
  const b = kit.batch('US camp'), f = kit.finish;
  const at = (x, z, turn, draw) => b.stamp([x, kit.y(x, z), z], turn, draw);
  at(158.5, 21.5, 0.05, () => tent(kit, b, { cross: true }));
  at(158, 31.6, -0.04, () => tent(kit, b, { cross: true }));
  at(169, 38.5, PI / 2 - 0.5, () => tent(kit, b, { w: 4.6, d: 6, h: 2.8, wall: 1.2 }));
  at(189, 86.6 - 20, 0.2, () => tent(kit, b, { w: 4.6, d: 6, h: 2.8, wall: 1.2 }));
  at(167.4, -20.5, 0, () => net(kit, b, 9, 8, 4));
  at(175.4, -27, 0, () => net(kit, b, 6.4, 10, 4.2));
  flag(kit, b, [169.4, kit.y(169.4, 71.6) + 8, 71.6]);
  const r = kit.random(8);
  const crates = (x, z, n, c) => at(x, z, r() * 3, () => {
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / 4) % 2, tier = Math.floor(i / 8);
      b.stamp([(i % 4) * 0.95 - 1.4, 0.253 + tier * 0.516, row * 0.62], (r() - 0.5) * 0.09, () => {
        b.box(c, [0, 0, 0], [0.869, 0.489, 0.551], f.boards);
        for (const q of [-1, 1]) {
          b.box(0x474231, [q * 0.312, 0, 0], [0.041, 0.51, 0.57], f.satin);
          b.box(0x9c8961, [q * 0.443, 0.056, 0], [0.039, 0.064, 0.27], f.boards);
        }
        b.box(0xb9a97e, [0.086, 0.029, (row - 0.5) * 0.554], [0.233, 0.105, 0.009], f.matte);
      });
    }
  });
  crates(161.8, -4.4, 14, 0x5f5a3a);
  crates(171.4, -4.6, 16, 0x6a6040);
  crates(171, 30, 12, 0x5f5a3a);
  crates(192, 71.4, 14, 0x6a6040);
  crates(1.4, 76.4, 12, 0x5f5a3a);
  for (const [x, z, n] of [[176.4, -6.6, 9], [193.6, 70, 8], [175.6, 18.6, 7]]) at(x, z, 0.2, () => {
    for (let i = 0; i < n; i++) {
      const dx = (i % 3) * 0.7, dz = Math.floor(i / 3) * 0.7;
      kit.turned(b, i % 4 ? 0x4c5136 : 0x65604b, [dx, 0, dz], [
        [-0.04, 0.3], [0.25, 0.3], [0.27, 0.319], [0.29, 0.3], [0.6, 0.3],
        [0.62, 0.319], [0.64, 0.3], [0.91, 0.3], [0.91, 0.28], [0.885, 0.28], [0.885, 0],
      ], 'y', f.satin, 12);
      b.cyl(0x312c22, [dx + 0.184, 0.897, dz], 0.047, 0.031, 'y', f.satin, 6);
    }
  });
  // Crashed fighter in the western field, nose in the earth
  b.stamp([-121, kit.y(-121, -52) + 0.7, -52], [0.2, 0.8, 0.16], () => fighter(kit, b, { wreck: true }));
  b.box(0x6a705f, [-115.4, kit.y(-115.4, -49) + 0.2, -49], [2.6, 0.1, 1.5], f.satin, [0.2, 0.5, 0.1]);
  kit.smoke([-121, kit.y(-121, -52) + 1.4, -50.6], { size: 1.1, height: 14, drift: 6, seconds: 10, puffs: 22, color: 0x2a2725 });
}

// ---- Rubble in the streets, graveyard, more ruins ----
function streets(kit, map) {
  const b = kit.batch('Rubble'), f = kit.finish, S = skins(kit, { soot: 0.6, seed: 5 }), r = kit.random(77);
  for (const [x, z, rx, rz, h] of [[66.6, 9.6, 1.8, 1.1, 0.7], [29, 27, 1.6, 2.2, 0.9], [54, 27.4, 1.5, 2.4, 1], [15, 19.6, 2.4, 1.2, 0.7], [92, 32.6, 2.6, 1.8, 0.9], [-3, 1.4, 1.6, 2, 0.8], [68, -26, 2.6, 2.2, 1.2], [43.6, 45.6, 1.4, 1.6, 0.6], [-14, 32, 2.2, 1.6, 0.8]]) rubble(kit, b, S, x, z, rx, rz, h, Math.round(x * 3 + 400), kit.y(x, z), 44);
  // Garden walls that still stand
  const wallAt = (x, z, turn, n) => b.stamp([x, kit.y(x, z), z], turn, () => { for (let i = 0; i < n; i++) { const h = 0.7 + r() * 1.5; b.box(0x7d5a45, [i * 1.02, h / 2, 0], [1.03, h, 0.34], S.brick); } });
  wallAt(65.6, -32, 0, 12); wallAt(-20, 33.6, 0, 9); wallAt(53, 34, 0, 7); wallAt(26, -33.4, PI / 2, 5); wallAt(74, 51.6, 0, 6); wallAt(-24, -28, 0, 8);
  // Graveyard beside the church
  const graves = [];
  for (let i = 0; i < 4; i++) for (let k = 0; k < 9; k++) if (r() > 0.14) graves.push({ x: 46 + i * 1.9 + r() * 0.3, z: -28 + k * 2.3 + r() * 0.4, turn: (r() - 0.5) * 0.25 });
  for (const g of graves) {
    g.y = kit.y(g.x, g.z);
    b.stamp([g.x, g.y, g.z], [(r() - 0.5) * 0.24, g.turn, (r() - 0.5) * 0.2], () => {
      if (r() > 0.45) { b.box(0x86827a, [0, 0.5, 0], [0.62, 1, 0.16], S.stone); b.cyl(0x86827a, [0, 1, 0], 0.31, 0.16, 'z', S.stone, 14); }
      else { b.box(0x5b4d3c, [0, 0.65, 0], [0.1, 1.3, 0.08], S.wood); b.box(0x5b4d3c, [0, 0.95, 0], [0.64, 0.1, 0.08], S.wood); }
      b.box(0x40382c, [0, 0.05, 0.85], [0.7, 0.14, 1.3], f.matte);
    });
  }
  kit.fence(kit.path([[44.6, -29.6], [53.4, -29.6], [53.6, -18], [53.6, -6.6], [44.8, -6.4]], 0.4), { style: 'wall', height: 0.9, color: 0x7d766a });
  // Loose bricks and beams, everywhere in town
  const loose = kit.scatter(330, { gap: 0.9, clear: 3.4, seed: 9, where: (x, z) => map.townAt(x, z) > 0.8 });
  kit.repeat('Loose bricks', loose.map((s) => ({ ...s, size: 0.7 + s.size * 0.5 })), (k) => {
    const q = kit.random(3);
    for (let i = 0; i < 7; i++) k.box([0x5c4037, 0x565049, 0x6b6355][i % 3], [(q() - 0.5) * 1.5, 0.07 + q() * 0.06, (q() - 0.5) * 1.5], [0.34, 0.14, 0.2], f.matte, [q() * 0.5, q() * 6, q() * 0.5]);
    k.box(0x4d3f30, [0.1, 0.13, 0.2], [1.5, 0.12, 0.14], f.matte, [0, 0.7, 0.05]);
  });
  // Broken poles along the front road, with cut wires
  const poles = [];
  for (let x = -120; x < 200; x += 21) { if (x > -62 && x < -12) continue; poles.push([x, (x < -60 ? 95.4 : 91.6 + (x > 130 ? 1.6 : 0)), (r() - 0.5) * 0.3]); }
  for (const [x, z, lean] of poles) {
    const y = kit.y(x, z), cut = r() > 0.72;
    b.stamp([x, y, z], [lean * 0.6, 0, lean], () => {
      b.cyl(0x54463a, [0, cut ? 2.1 : 3.8, 0], 0.13, cut ? 4.4 : 7.8, 'y', S.wood, 8, 0.1);
      if (cut) { b.rod(0x54463a, [0.1, 4.2, 0], [2.6, 0.3, 0.8], 0.1, S.wood, 7); return; }
      for (const h of [7.1, 6.5]) { b.box(0x54463a, [0, h, 0], [0.12, 0.12, 1.7], S.wood); for (const z of [-0.7, -0.25, 0.25, 0.7]) b.cyl(0xb9b6aa, [0, h + 0.14, z], 0.05, 0.15, 'y', f.satin, 7); }
      b.pipe(0x1e1c1a, [[0, 7.2, 0.7], [1.2, 5.2, 0.8], [1.9, 2.4, 1], [2.3, 0.1, 1.5]], 0.018, f.matte);
    });
  }
}

// ---- Left of the river, and around the roundhouse ----
function countryside(kit) {
  const b = kit.batch('Railway yard'), f = kit.finish, S = skins(kit, { soot: 0.7, seed: 14 });
  const at = (x, z, turn, draw) => b.stamp([x, kit.y(x, z), z], turn, draw);
  // Water tower
  at(-124, 68.6, PI, () => waterTower(kit, b, S));
  // Coal heap with a wooden wall
  at(-131, 85.2, 0, () => {
    const r = kit.random(6);
    b.ball(0x19191a, [0, 0.1, 0], [4.6, 1.9, 2.4], f.matte);
    for (let i = 0; i < 170; i++) { const u = r() * 2 - 1, v = r() * 2 - 1, h = 1.9 * Math.sqrt(Math.max(0, 1 - u * u - v * v)); if (u * u + v * v < 1) b.stone(i % 4 ? 0x1a1a1b : 0x29292b, [u * 4.6, 0.1 + h, v * 2.4], [0.22, 0.18, 0.24], f.matte, [r() * 6, r() * 6, 0]); }
    b.box(0x54463a, [0, 0.7, 2.6], [9.4, 1.4, 0.14], f.boards);
  });
  for (const [x, z, a] of [[-104, 82, 0.1], [-104.6, 83.4, -0.1], [-97, 80.6, 0.4]]) at(x, z, a, () => { for (let i = 0; i < 7; i++) b.box(0x4d3a2a, [0, 0.12 + Math.floor(i / 4) * 0.2, (i % 4) * 0.36 - 0.5], [2.6, 0.18, 0.26], S.wood); });
  // Fences and hedges of the western farms
  const post = { style: 'post', height: 1.1, color: 0x5d5041 };
  kit.fence([[-140, -28], [-134, -46], [-114, -44], [-112, -28]], post);
  kit.fence([[-139, 24], [-138, 46], [-116, 48]], post);
  kit.fence([[-93, 35], [-85, 43], [-72, 49], [-61, 53]], { style: 'hedge', height: 1.5, color: 0x4a5230 });
  kit.fence([[-140, 2], [-126, 1], [-112, -1]], { style: 'hedge', height: 1.4, color: 0x4a5230 });
  kit.fence([[-122, -72], [-100, -74], [-93, -76]], { style: 'hedge', height: 1.5, color: 0x4a5230 });
  // Hay drying on racks behind the farm. Overlapping courses with loose
  // ends, bound at the top to keep the straw out of the mud.
  const straw = kit.random(613);
  const hay = kit.material({ roughness: 1, dress: { color: `
    vec2 p=vec2(kPos.x+kPos.z*.63,kPos.y);
    float v=.71+.4*kNoise(p*vec2(4.,2.));
    if(kSeen(.08)>0.) v+=.6*(kNoise(p*vec2(45.,6.)+kPos.y*3.)-.5)*kSeen(.08);
    diffuseColor.rgb*=v;` } });
  for (const [x, z] of [[-134, -30], [-130, -28], [-126, -26.5], [-134, 42], [-130, 44]]) at(x, z, x, () => {
    b.cyl(0x54463a, [0, 1.2, 0], 0.073, 2.74, 'y', S.wood, 6, 0.054);
    for (let i = 0; i < 3; i++) {
      const w = 1.11 - 0.274 * i, y = 0.24 + i * 0.66;
      kit.sections(b, [0x79613b, 0xa1844a, 0xab9055][i],
        [[y, w * 0.85, w * 0.85], [y + 0.1, w, w], [y + 0.5, w * 0.89, w * 0.89],
          [y + 0.91, i < 2 ? w * 0.63 : 0.078, i < 2 ? w * 0.65 : 0.09]], 17, hay,
        (p, a, row) => { p.y += (straw() - 0.5) * 0.105; p.z += Math.sin(4 * a + row) * 0.073; });
      for (let k = 0; k < 17; k++) b.stamp([0, y, 0], (k + straw() * 0.8) * 2 * PI / 17, () => {
        b.rod(straw() < 0.3 ? 0xb9a069 : 0x8c7041, [0, -0.061 + straw() * 0.18, w * 1.035], [0.062, 0.68, w * 0.68], 0.022 + straw() * 0.027, f.matte, 3);
      });
    }
  });
  at(-135.6, 38.8, -0.62, () => farmCart(kit, b, S));
}

function plants(kit, map) {
  const { townAt, yard } = map, r = kit.random(31);
  const near = (x, z, list, d) => list.some(([a, c]) => Math.hypot(a - x, c - z) < d);
  for (const [, pts] of LANES) for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k <= 4; k++) kit.block(pts[i][0] + ((pts[i + 1][0] - pts[i][0]) * k) / 4, pts[i][1] + ((pts[i + 1][1] - pts[i][1]) * k) / 4, 3.4);
  for (const [x, z, q] of [[103, -9, 7], [158.5, 21.5, 6], [158, 31.6, 6], [169, 38.5, 5], [189, 66.6, 5], [167, -20, 7], [175, -27, 7], [-121, -52, 7], [-124, 68.6, 5], [-131, 85.2, 6], [-104, 82, 3], [-97, 80.6, 3], [74, 77, 6], [-36, 86, 17], [-14, 90, 9], [-57, 1, 9], [-74, 12, 6]]) kit.block(x, z, q);
  kit.block(-86, -4.7, 7.7);
  // Steep slopes too, but not in front of the tunnel mouths
  const steep = [];
  for (let i = 0; i < 9000 && steep.length < 520; i++) {
    const x = 62 + r() * 98, z = -96 + r() * 57, y = kit.y(x, z);
    if (y < 8.2 || r() > 0.3 + 0.7 * kit.smooth(0.36, 0.52, kit.noise(x * 0.08, z * 0.08))) continue;
    const t = kit.track.near(x, z);
    if (t.distance < 5.5 && y < t.y + 7.5) continue;
    if (steep.some((s) => Math.hypot(s.x - x, s.z - z) < 2)) continue;
    steep.push({ x, z, rail: 20 });
  }
  kit.trees(steep.map((s) => ({ x: s.x, z: s.z, kind: r() < 0.88 ? 'spruce' : 'broadleaf', h: 5.5 + r() * 5, color: [0x2c3a28, 0x34422b, 0x283526, 0x3c4a2f][Math.floor(r() * 4)], tall: s.rail > 7 })));
  const forest = kit.scatter(260, { gap: 2.7, clear: 4, seed: 3, where: (x, z, { y, slope }) => {
    if (slope > 0.82) return false;
    if (x > 60 && z < -36) return y > 7 ? 0 : 0.14;
    if (x < -150 && z < -18) return y > 4 ? 0.95 : 0.3;
    if (x > 188 && z < -40) return 0.9;
    return false;
  } });
  kit.trees(forest.map((s) => { const q = r(); return { x: s.x, z: s.z, kind: q < 0.86 ? 'spruce' : 'broadleaf', h: (q < 0.86 ? 8 : 7) + r() * 4.5, color: [0x2c3a28, 0x34422b, 0x283526, 0x3c4a2f][Math.floor(r() * 4)], tall: s.rail > 9 }; }));
  const single = kit.scatter(110, { gap: 5, clear: 5, seed: 8, where: (x, z) => {
    if (townAt(x, z) > 0.05 || yard(x, z) < 40) return false;
    if (x > 95 && x < 150 && z > -38) return false;
    if (map.river.near(x, z).distance < 22) return 0.55;
    if (x < -60) return 0.32;
    return z < -86 || z > 90 ? 0.5 : x > 150 ? 0.18 : 0.05;
  } });
  kit.trees(single.map((s, i) => {
    // Low hedges keep the wheels in view between the station and depot.
    const short = s.x > -110 && s.x < -15 && s.z > 66 && s.z < 85;
    const pine = !short && i % 5 === 0, bush = short || (!pine && i % 3 === 0);
    return {
      x: s.x, z: s.z, kind: pine ? 'spruce' : bush ? 'bush' : 'broadleaf',
      h: pine ? 9 + r() * 3 : bush ? 1.6 + r() : 6 + r() * 3,
      color: pine ? 0x33402a : [0x4a5230, 0x565a34, 0x434d2d][i % 3],
    };
  }));
  // Fruit trees bloom at the farms, war or not
  const bloom = kit.scatter(18, { gap: 4.4, clear: 5, seed: 5, where: (x, z) => near(x, z, [[-126, 24], [-134, 34], [-126, -46], [186, 88], [-18, 40]], 11) });
  kit.trees(bloom.map((s) => ({ x: s.x, z: s.z, kind: 'blossom', h: 4 + r() * 1.6, color: 0xd9cfc8 })));
  // Burnt and splintered trees around the front
  const dead = kit.scatter(46, { gap: 4, clear: 4.6, seed: 12, where: (x, z) => {
    if (x > 100 && x < 146 && z > -40 && z < 58) return 0.5;
    if (x > 66 && x < 100 && z < -32 && z > -48) return 0.9;
    if (x > 20 && x < 160 && z > 88) return 0.5;
    return townAt(x, z) > 0.8 ? 0.12 : false;
  } });
  kit.repeat('Burnt trees', dead.map((s) => ({ ...s, size: 0.75 + r() * 0.5 })), (b) => burntTree(kit, b));
  const low = kit.scatter(150, { gap: 2.2, clear: 3, seed: 15, where: (x, z) => (townAt(x, z) > 0.05 || yard(x, z) < 34 ? false : map.river.near(x, z).distance < 16 ? 0.9 : x < -60 || x > 150 ? 0.3 : 0.12) });
  kit.trees(low.map((s, i) => ({ x: s.x, z: s.z, kind: i % 2 ? 'shrub' : 'bush', h: 0.8 + r() * 0.9, color: [0x474c2c, 0x554f30, 0x3f472a][i % 3] })));
  kit.rocks(kit.scatter(150, { gap: 1.6, clear: 3, seed: 21, where: (x, z, { y, slope }) => (x > 62 && z < -40 && y > 3 ? 0.4 + slope : map.river.near(x, z).distance < 13 ? 0.6 : false) }), 0x5f5a50);
}

function farmCart(kit, b, S) {
  const { matte, blackIron } = kit.finish, brown = 0x684528;
  for (const x of [-0.85, 0.85]) {
    b.cyl(0x403931, [x, 0.53, 0], 0.088, 2.08, 'z', blackIron, 7);
    for (const z of [-0.918, 0.918]) {
      b.ring(0x373432, [x, 0.53, z], 0.491, 0.047, 'z', blackIron, 14);
      b.cyl(brown, [x, 0.53, z], 0.104, 0.17, 'z', matte, 9);
      for (let n = 0; n < 6; n++) b.box(brown, [x, 0.53, z], [0.96, 0.047, 0.052], matte, [0, 0, n * PI / 6]);
    }
  }
  b.box(brown, [0, 0.71, 0], [2.91, 0.138, 1.45], S.wood);
  for (const s of [-1, 1]) {
    b.rod(brown, [1, 0.61, 0.58*s], [3.1, 0.05, 0.39*s], 0.059, matte, 6);
    for (const x of [-1.25, 0, 1.25]) b.box(0x523c2c, [x, 1.105, s*0.733], [0.073, 0.87, 0.067], matte);
    for (let i = 0; i < 4; i++) {
      b.box(brown, [0, 0.845 + i*0.17, 0.67*s], [2.85, 0.135, 0.073], S.wood);
      b.box(brown, [1.4*s, 0.845 + i*0.17, 0], [0.069, 0.135, 1.37], S.wood);
    }
  }
}
